"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { ErrorLine, LEAD, Field, PageHead, Panel, Rule, Select, TextInput, YesNo } from "@/components/app/ui";
import { ASSET_TYPE, ENVIRONMENT, MATERIAL } from "@/lib/labels";
import { useStore } from "@/lib/store/StoreProvider";
import { RuleError, createAsset, type Asset } from "@/lib/store/model";

type Flags = { isInsulated: boolean | null; isPressureContaining: boolean | null; failureCouldInjure: boolean | null };

export default function NewAsset() {
  const { update } = useStore();
  const router = useRouter();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [assetType, setAssetType] = useState<Asset["assetType"]>("tank");
  const [material, setMaterial] = useState<Asset["material"]>("carbon_steel");
  const [environment, setEnvironment] = useState<Asset["environment"]>("atmospheric_marine");
  const [flags, setFlags] = useState<Flags>({ isInsulated: null, isPressureContaining: null, failureCouldInjure: null });
  const [error, setError] = useState("");

  const unanswered = Object.values(flags).some((v) => v === null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (unanswered) return setError("Answer the three safety questions. They decide when a finding goes to a human.");
    try {
      const asset = update((s, ctx) =>
        createAsset(s, ctx, {
          name,
          location,
          assetType,
          material,
          coatingStatus: "coated",
          environment,
          isInsulated: flags.isInsulated!,
          isPressureContaining: flags.isPressureContaining!,
          failureCouldInjure: flags.failureCouldInjure!,
        }),
      );
      if (asset) router.push(`/assets/${asset.id}`);
    } catch (err) {
      setError(err instanceof RuleError ? err.message : "The asset could not be saved.");
    }
  }

  return (
    <Shell breadcrumb={["Assets", "New asset"]} current="assets">
      <PageHead title="Add an asset" lead="Name it as it is tagged on site. Three safety questions decide when a finding must go to a human." />
      <form onSubmit={save} className="flex max-w-[720px] flex-col gap-8" noValidate>
        <Panel className="flex flex-col gap-6 p-5 md:p-8">
          <Field label="Name" htmlFor="name" hint="As it is tagged on site, for example Tank T-04 or Line 6-HC-112.">
            <TextInput id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required />
          </Field>
          <Field label="Location" htmlFor="location" hint="Optional. Plant area, jetty or gridline.">
            <TextInput id="location" value={location} onChange={(e) => setLocation(e.target.value)} autoComplete="off" />
          </Field>
          <div className="grid gap-6 md:grid-cols-3">
            <Field label="Type" htmlFor="type">
              <Select id="type" value={assetType} onChange={(e) => setAssetType(e.target.value as Asset["assetType"])}>
                {Object.entries(ASSET_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Material" htmlFor="material">
              <Select id="material" value={material} onChange={(e) => setMaterial(e.target.value as Asset["material"])}>
                {Object.entries(MATERIAL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Environment" htmlFor="environment">
              <Select id="environment" value={environment} onChange={(e) => setEnvironment(e.target.value as Asset["environment"])}>
                {Object.entries(ENVIRONMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
          </div>
          <p className="m-0 border-l-2 border-line-strong pl-3 text-[13px] leading-[18px] text-muted">
            Phase 1 grades coated steel on ISO 4628-3. Stainless steel, cast iron and bare steel are out of scope, so they are not offered.
          </p>
        </Panel>

        <div className="flex flex-col gap-5">
          <Rule>Safety questions</Rule>
          <p className={`m-0 max-w-[600px] ${LEAD} text-muted`}>
            These never lower a grade. They decide which findings Anode refuses to call on its own and sends to a qualified inspector.
          </p>
          <YesNo label="Is it insulated or clad?" value={flags.isInsulated} onChange={(v) => setFlags({ ...flags, isInsulated: v })} />
          <YesNo label="Does it contain pressure?" value={flags.isPressureContaining} onChange={(v) => setFlags({ ...flags, isPressureContaining: v })} />
          <YesNo label="Could its failure injure someone?" value={flags.failureCouldInjure} onChange={(v) => setFlags({ ...flags, failureCouldInjure: v })} />
        </div>

        <ErrorLine>{error}</ErrorLine>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Save asset</Button>
          <Button variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </Shell>
  );
}
