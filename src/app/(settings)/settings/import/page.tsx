"use client";

import { SettingsHeading } from "@/components/settings/settings-heading";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { ChevronDown, Upload } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import type { TranslationKey } from "@/lib/i18n/types";
import { useSelectedMailbox } from "@/components/mailbox-provider";
import { Button, Checkbox, Input, Label, Panel, Select } from "@/design-system";
import { ImportJobs } from "@/components/settings/import-jobs";
import { importMessageFiles } from "@/components/settings/import-messages-utils";
import { TakeoutDataImport } from "@/components/settings/takeout-data-import";
import { TakeoutImport } from "@/components/settings/takeout-import";
import type {
  ImapFormState,
  ImportSourceItem,
  ImportSourceSection,
  ImportTab,
  ImportProgress,
} from "./types";
import {
  ensureImportDestination,
  fetchImapFolders,
  filterCustomImapFolders,
  getFileImportSource,
  getFolderImportSource,
  getSelectedImportSources,
  importSourceOptions,
  resolveImapSourceFolder,
  startImapImport,
} from "./utils";

const initialImapForm: ImapFormState = {
  host: "",
  port: "993",
  secure: true,
  username: "",
  password: "",
  folder: "INBOX",
  limit: "100",
  importAll: true,
};

const defaultSections = importSourceOptions.map((option) => option.value);

const SECTION_LABEL_KEYS: Record<ImportSourceSection, TranslationKey> = {
  inbox: "navigation.inbox",
  sent: "navigation.sent",
  drafts: "navigation.drafts",
  archived: "navigation.archived",
  spam: "navigation.spam",
  trash: "navigation.trash",
  others: "importPage.others",
};

export default function SettingsImportPage() {
  const { t } = useLanguage();
  // System sections are translated; folders discovered on the source keep their own names.
  const sourceLabel = (source: ImportSourceItem) => source.sourceSection ? t(SECTION_LABEL_KEYS[source.sourceSection]) : source.label;
  const { selectedMailbox } = useSelectedMailbox();
  const [activeTab, setActiveTab] = useState<ImportTab>("file");
  const [selectedSections, setSelectedSections] =
    useState<ImportSourceSection[]>(defaultSections);
  const [files, setFiles] = useState<File[]>([]);
  const [fileStarted, setFileStarted] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileProgress, setFileProgress] = useState<ImportProgress | null>(null);
  const [imapForm, setImapForm] = useState<ImapFormState>(initialImapForm);
  const [imapStarted, setImapStarted] = useState(false);
  const [jobsRefresh, setJobsRefresh] = useState(0);
  const [imapError, setImapError] = useState<string | null>(null);
  const [imapLoading, setImapLoading] = useState(false);
  const [imapProgress, setImapProgress] = useState<ImportProgress | null>(null);
  const selectedSources = useMemo(
    () => getSelectedImportSources(selectedSections),
    [selectedSections],
  );
  const fileImportSource = getFileImportSource(selectedSources);
  const sourceSummary =
    selectedSources.length > 0
      ? selectedSources.map(sourceLabel).join(", ")
      : t("importPage.selectSections");

  function toggleSection(section: ImportSourceSection, checked: boolean) {
    setSelectedSections((current) => {
      if (checked)
        return current.includes(section) ? current : [...current, section];
      return current.filter((item) => item !== section);
    });
  }

  async function getDestination(source: ImportSourceItem): Promise<string> {
    if (!selectedMailbox?.id) throw new Error(t("importPage.selectMailboxFirst"));
    return ensureImportDestination(selectedMailbox.id, source);
  }

  async function onFileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMailbox?.id || selectedSources.length === 0) return;

    setFileLoading(true);
    setFileError(null);
    setFileStarted(false);
    setFileProgress({ completed: 0, total: 100, label: t("importPage.preparing") });
    try {
      const destination = await getDestination(fileImportSource);
      await importMessageFiles(
        selectedMailbox.id,
        files,
        destination,
        (percentage) =>
          setFileProgress({
            completed: percentage,
            total: 100,
            label: t("importPage.uploading"),
          }),
      );
      setFileStarted(true);
      setJobsRefresh((count) => count + 1);
    } catch (error) {
      setFileError(
        error instanceof Error ? error.message : t("importPage.fileFailed"),
      );
    } finally {
      setFileLoading(false);
      setFileProgress(null);
    }
  }

  async function onImapSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMailbox?.id || selectedSources.length === 0) return;
    setImapLoading(true);
    setImapError(null);
    setImapStarted(false);
    setImapProgress({
      completed: 0,
      total: 1,
      label: t("importPage.discovering"),
    });
    try {
      const discoveredFolders = await fetchImapFolders(imapForm);
      const expandedSources: ImportSourceItem[] = [];
      for (const source of selectedSources) {
        if (source.id === "system:others") {
          expandedSources.push(
            ...filterCustomImapFolders(discoveredFolders, selectedSources).map(
              getFolderImportSource,
            ),
          );
        } else {
          expandedSources.push(source);
        }
      }

      const sources: { folder: string; destination: string }[] = [];
      for (const source of expandedSources) {
        sources.push({
          folder: resolveImapSourceFolder(source, discoveredFolders),
          destination: await getDestination(source),
        });
      }
      await startImapImport(selectedMailbox.id, imapForm, sources);
      setImapStarted(true);
      setJobsRefresh((count) => count + 1);
      setImapForm((current) => ({ ...current, password: "" }));
    } catch (error) {
      setImapError(
        error instanceof Error ? error.message : t("importPage.imapFailed"),
      );
    } finally {
      setImapLoading(false);
      setImapProgress(null);
    }
  }

  return (
    <div className="space-y-6">
      <SettingsHeading title={t("importPage.title")} description={t("importPage.description")} />

      <ImportJobs refreshKey={jobsRefresh} />

      <Panel padding="none" className="space-y-5 p-4 sm:p-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="import-source">{t("importPage.source")}</Label>
          <Select
            id="import-source"
            value={activeTab}
            onChange={(event) =>
              setActiveTab(event.target.value as ImportTab)
            }
            containerClassName="w-full sm:max-w-80"
            className="min-h-10 text-sm"
          >
            <option value="file">{t("importPage.backupFile")}</option>
            <option value="imap">{t("importPage.imap")}</option>
            <option value="takeout">{t("importPage.takeout")}</option>
            <option value="takeoutData">{t("importPage.takeoutData")}</option>
          </Select>
        </div>
        {activeTab === "takeout" ? (
          <TakeoutImport />
        ) : activeTab === "takeoutData" ? (
          <TakeoutDataImport />
        ) : (
        <>
        <details className="group rounded-lg border border-line-subtle px-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-2 text-sm focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 space-y-0.5">
              <span className="block font-medium text-fg">{t("importPage.chooseSections")}</span>
              <span className="block wrap-anywhere text-xs text-fg-muted">{sourceSummary}</span>
            </span>
            <ChevronDown size={16} className="shrink-0 text-fg-muted group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-x-4 border-t border-line-subtle py-2 sm:grid-cols-2">
            {importSourceOptions.map((option) => (
              <label key={option.value} className="flex min-h-10 items-center gap-2 py-1 text-sm text-fg-secondary">
                <Checkbox checked={selectedSections.includes(option.value)} onChange={(event) => toggleSection(option.value, event.target.checked)} />
                <span className="min-w-0 wrap-anywhere">{t(SECTION_LABEL_KEYS[option.value])}</span>
              </label>
            ))}
          </div>
        </details>

        {activeTab === "file" ? (
          <>
            <form onSubmit={onFileSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="import-files">{t("importPage.selectFile")}</Label>
                <Input
                  id="import-files"
                  type="file"
                  accept=".eml,.mbox,.mbx,message/rfc822,application/mbox"
                  multiple
                  onChange={(event) =>
                    setFiles(Array.from(event.target.files ?? []))
                  }
                  className="block w-full rounded-md border border-line bg-white px-3 py-1 text-sm shadow-sm shadow-neutral-200/50 file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
                />
                <p className="text-xs leading-5 text-fg-muted">
                  {t("importPage.fileHint", { section: sourceLabel(fileImportSource) })}
                </p>
              </div>
              {selectedSections.includes("others") && (
                <p className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                  {t("importPage.othersNote")}
                </p>
              )}
              <Button
                type="submit"
                disabled={
                  !selectedMailbox ||
                  selectedSources.length === 0 ||
                  files.length === 0 ||
                  fileLoading
                }
              >
                {fileLoading ? t("import.importing") : t("importPage.importFiles")}
              </Button>
              {fileProgress && (
                <div
                  className="space-y-1 text-xs text-fg-muted"
                  aria-live="polite"
                >
                  <div className="flex justify-between">
                    <span>{fileProgress.label}</span>
                    <span>{fileProgress.completed}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full bg-primary transition-[width]"
                      style={{ width: `${fileProgress.completed}%` }}
                    />
                  </div>
                </div>
              )}
              {fileStarted && (
                <p className="rounded-lg border border-line bg-success-tint px-4 py-3 text-sm text-success">
                  {t("importJobs.started")}
                </p>
              )}
              {fileError && (
                <p className="rounded-lg border border-danger-line bg-danger-tint px-4 py-3 text-sm text-danger">
                  {fileError}
                </p>
              )}
            </form>
          </>
        ) : (
          <>
            <form onSubmit={onImapSubmit} className="space-y-4">
              <div className="grid gap-3 md:grid-cols-[1fr_110px]">
                <div className="space-y-2">
                  <Label htmlFor="imap-host">{t("importPage.host")}</Label>
                  <Input
                    id="imap-host"
                    value={imapForm.host}
                    onChange={(event) =>
                      setImapForm({ ...imapForm, host: event.target.value })
                    }
                    placeholder="imap.gmail.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imap-port">{t("importPage.port")}</Label>
                  <Input
                    id="imap-port"
                    type="number"
                    value={imapForm.port}
                    onChange={(event) =>
                      setImapForm({ ...imapForm, port: event.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="imap-username">{t("importPage.username")}</Label>
                  <Input
                    id="imap-username"
                    value={imapForm.username}
                    onChange={(event) =>
                      setImapForm({
                        ...imapForm,
                        username: event.target.value,
                      })
                    }
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imap-password">
                    {t("importPage.passwordOrApp")}
                  </Label>
                  <Input
                    id="imap-password"
                    type="password"
                    value={imapForm.password}
                    onChange={(event) =>
                      setImapForm({
                        ...imapForm,
                        password: event.target.value,
                      })
                    }
                    autoComplete="off"
                  />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="imap-limit">
                    {imapForm.importAll
                      ? t("importPage.perBatch")
                      : t("importPage.perSource")}
                  </Label>
                  <Input
                    id="imap-limit"
                    type="number"
                    min={1}
                    max={100}
                    value={imapForm.limit}
                    onChange={(event) =>
                      setImapForm({
                        ...imapForm,
                        limit: event.target.value,
                      })
                    }
                  />
                </div>
                <label className="flex items-end gap-2 pb-2 text-sm text-fg-secondary">
                  <Checkbox
                    checked={imapForm.importAll}
                    onChange={(event) =>
                      setImapForm({
                        ...imapForm,
                        importAll: event.target.checked,
                      })
                    }
                  />
                  {t("importPage.importAll")}
                </label>
                <label className="flex items-end gap-2 pb-2 text-sm text-fg-secondary">
                  <Checkbox
                    checked={imapForm.secure}
                    onChange={(event) =>
                      setImapForm({
                        ...imapForm,
                        secure: event.target.checked,
                      })
                    }
                  />
                  {t("importPage.useTls")}
                </label>
              </div>
              <p className="rounded-lg border border-line bg-surface-subtle px-4 py-3 text-xs leading-5 text-fg-muted">
                {t("importPage.imapNote")}
              </p>
              <Button
                type="submit"
                disabled={
                  !selectedMailbox ||
                  selectedSources.length === 0 ||
                  !imapForm.host ||
                  !imapForm.username ||
                  !imapForm.password ||
                  imapLoading
                }
              >
                <Upload className="h-4 w-4" />
                {imapLoading ? t("import.importing") : t("importPage.importSources")}
              </Button>
              {imapProgress && (
                <div
                  className="space-y-1 text-xs text-fg-muted"
                  aria-live="polite"
                >
                  <div className="flex justify-between">
                    <span>{imapProgress.label}</span>
                    <span>
                      {imapProgress.completed}/{imapProgress.total}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full bg-primary transition-[width]"
                      style={{
                        width: `${Math.round((imapProgress.completed / imapProgress.total) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
              {imapStarted && (
                <p className="rounded-lg border border-line bg-success-tint px-4 py-3 text-sm text-success">
                  {t("importJobs.started")}
                </p>
              )}
              {imapError && (
                <p className="rounded-lg border border-danger-line bg-danger-tint px-4 py-3 text-sm text-danger">
                  {imapError}
                </p>
              )}
            </form>
          </>
        )}
        </>
        )}
      </Panel>
    </div>
  );
}
