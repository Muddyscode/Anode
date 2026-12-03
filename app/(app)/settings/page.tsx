"use client";

import { useState } from "react";
import { Button } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { useTheme } from "@/components/app/ThemeSwitch";
import { Choice, ErrorLine, Field, LEAD, PageHead, Panel, Rule, TextInput } from "@/components/app/ui";
import { clearAll } from "@/lib/store/db";
import { useStore } from "@/lib/store/StoreProvider";

export default function Settings() {
  const { state, update } = useStore();
  const [theme, setTheme] = useTheme();
  const [name, setName] = useState(state.profile?.name ?? "");
  const [qualification, setQualification] = useState(state.profile?.qualification ?? "");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `anode-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <Shell breadcrumb={["Settings"]}>
      <PageHead title="Settings" />

      <section aria-labelledby="signer" className="flex max-w-[720px] flex-col gap-5">
        <Rule id="signer">Inspector</Rule>
        <p className={`m-0 ${LEAD} text-muted`}>Printed on every report you sign, beside the statement that it is a screening record.</p>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(false);
            if (!name.trim() || !qualification.trim()) return setError("Add both your name and your qualification.");
            setError("");
            update((s) => ({ ...s, profile: { name: name.trim(), qualification: qualification.trim() } }));
            setSaved(true);
          }}
        >
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Full name" htmlFor="name">
              <TextInput id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </Field>
            <Field label="Qualification" htmlFor="qualification" hint="For example AMPP CIP Level 2, or API 510 inspector.">
              <TextInput id="qualification" value={qualification} onChange={(e) => setQualification(e.target.value)} />
            </Field>
          </div>
          <ErrorLine>{error}</ErrorLine>
          <div className="flex items-center gap-4">
            <Button type="submit">Save</Button>
            {saved && <span role="status" className="text-body text-muted">Saved.</span>}
          </div>
        </form>
      </section>

      <section aria-labelledby="appearance" className="flex max-w-[720px] flex-col gap-5">
        <Rule id="appearance">Appearance</Rule>
        <Choice
          label="Theme"
          value={theme}
          options={[
            { value: "system", label: "Match the device" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          onChange={setTheme}
        />
      </section>

      <section aria-labelledby="data" className="flex max-w-[720px] flex-col gap-5">
        <Rule id="data">Your data</Rule>
        <p className={`m-0 ${LEAD} text-muted`}>
          Everything is stored in this browser on this device: {state.assets.length} asset{state.assets.length === 1 ? "" : "s"}, {state.inspections.length} inspection{state.inspections.length === 1 ? "" : "s"}, {state.reports.length} report{state.reports.length === 1 ? "" : "s"}. Nothing is uploaded except the photo sent to the explain step when it is switched on.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={exportData}>Export as JSON</Button>
          {!confirmDelete ? (
            <Button variant="escalate" onClick={() => setConfirmDelete(true)}>Delete all data</Button>
          ) : (
            <Panel className="flex w-full flex-col gap-4 p-5">
              <p className="m-0 text-body text-ink">This deletes every asset, photo, finding and signed PDF on this device. It cannot be undone.</p>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="escalate"
                  onClick={async () => {
                    await clearAll();
                    window.location.href = "/assets";
                  }}
                >
                  Delete everything
                </Button>
                <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Keep my data</Button>
              </div>
            </Panel>
          )}
        </div>
      </section>
    </Shell>
  );
}
