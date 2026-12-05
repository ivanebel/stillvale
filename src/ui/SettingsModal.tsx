import { Download, Info, RefreshCw, RotateCcw, Save, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { formatDateTime, formatNumber } from "../engine/formulas";
import { useGameStore } from "../store/gameStore";
import { usePwaStore } from "../store/pwaStore";
import { Modal } from "./components/Modal";

type SettingsModalProps = {
  onClose: () => void;
};

export function SettingsModal({ onClose }: SettingsModalProps) {
  const savedAt = useGameStore((store) => store.savedAt);
  const exportSave = useGameStore((store) => store.exportSave);
  const importSave = useGameStore((store) => store.importSave);
  const reset = useGameStore((store) => store.reset);
  const canInstall = usePwaStore((store) => store.canInstall);
  const installed = usePwaStore((store) => store.installed);
  const offlineReady = usePwaStore((store) => store.offlineReady);
  const updateReady = usePwaStore((store) => store.updateReady);
  const install = usePwaStore((store) => store.install);
  const applyUpdate = usePwaStore((store) => store.applyUpdate);
  const [status, setStatus] = useState<string | null>(null);
  const [installStatus, setInstallStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = exportSave();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `stillvale-save-${date}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus(`Save exported (${formatNumber(blob.size)} bytes).`);
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importSave(text);
    setStatus(result.ok ? "Save imported." : result.error ?? "Could not import that save.");
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setStatus("Click reset again to confirm. This cannot be undone.");
      return;
    }
    reset();
    setConfirmReset(false);
    setStatus("A new valley has been started.");
  };

  const handleInstall = async () => {
    const accepted = await install();
    setInstallStatus(
      accepted
        ? "Stillvale is being installed."
        : "The install prompt was dismissed. You can try again from the browser menu.",
    );
  };

  return (
    <Modal
      title="Settings"
      eyebrow="Stillvale · v0.10.0"
      onClose={onClose}
      size="lg"
      footer={
        <button className="btn btn--ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="settings-section">
        <div className="settings-section-head">
          <h3>
            <Save size={15} />
            Save data
          </h3>
          <span className="muted-label">Last saved {formatDateTime(savedAt)}</span>
        </div>
        <p className="settings-copy">
          The game autosaves to this browser every 15 seconds and whenever you leave the page.
          Export a file if you want a backup or want to move the valley to another device.
        </p>
        <div className="settings-actions">
          <button className="btn btn--ghost" onClick={handleExport}>
            <Download size={14} />
            Export save
          </button>
          <button className="btn btn--ghost" onClick={() => fileInput.current?.click()}>
            <Upload size={14} />
            Import save
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              void handleImport(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <button
            className={`btn ${confirmReset ? "btn--danger" : "btn--ghost"}`}
            onClick={handleReset}
          >
            <RotateCcw size={14} />
            {confirmReset ? "Confirm reset" : "Reset save"}
          </button>
        </div>
        {status ? <p className="settings-status">{status}</p> : null}
      </div>

      <div className="settings-section">
        <div className="settings-section-head">
          <h3>
            <Download size={15} />
            Install & offline
          </h3>
          <span className={`pill${offlineReady ? " pill--live" : ""}`}>
            {installed ? "Installed" : offlineReady ? "Offline ready" : "Browser mode"}
          </span>
        </div>
        <p className="settings-copy">
          Install Stillvale for a standalone window, a home-screen icon, and an
          offline game shell. Music still streams when you have a connection.
        </p>
        <div className="settings-actions">
          {installed ? (
            <span className="muted-label">Running as an installed app.</span>
          ) : canInstall ? (
            <button className="btn btn--primary" onClick={() => void handleInstall()}>
              <Download size={14} />
              Install Stillvale
            </button>
          ) : (
            <span className="muted-label">
              Use the browser menu → Install app / Add to Home Screen.
            </span>
          )}
          {updateReady ? (
            <button className="btn btn--ghost" onClick={applyUpdate}>
              <RefreshCw size={14} />
              Reload update
            </button>
          ) : null}
        </div>
        {installStatus ? (
          <p className="settings-status" role="status">
            {installStatus}
          </p>
        ) : null}
      </div>

      <div className="settings-section">
        <div className="settings-section-head">
          <h3>
            <Info size={15} />
            About this build
          </h3>
          <span className="pill">v0.10.0</span>
        </div>
        <dl className="settings-list">
          <div>
            <dt>Phase</dt>
            <dd>6 — new skills, deeper areas, cultivation, PWA, the valley home, and pixel scenes</dd>
          </div>
          <div>
            <dt>Skills live</dt>
            <dd>23 skills across gathering, artisan, disciplines, passive, and combat</dd>
          </div>
          <div>
            <dt>Level cap</dt>
            <dd>99</dd>
          </div>
          <div>
            <dt>Offline cap</dt>
            <dd>24 hours</dd>
          </div>
          <div>
            <dt>Death penalty</dt>
            <dd>None — you wake up in the village with your gear</dd>
          </div>
        </dl>
        <p className="settings-copy">
          A calm browser idle game inspired by the shape of Melvor Idle. All setting, names,
          text, and data here are original to Stillvale.
        </p>
      </div>
    </Modal>
  );
}
