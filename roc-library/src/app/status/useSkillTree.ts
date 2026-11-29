"use client";

import { useEffect, useState } from "react";
import type { SkillDescFile, SkillTreeFile } from "@/types/skillTree";

const read = <T,>(url: string) => fetch(url).then((res) => (res.ok ? (res.json() as Promise<T>) : Promise.reject(new Error(String(res.status)))));

let treeRequest: Promise<SkillTreeFile> | undefined;
let descRequest: Promise<SkillDescFile> | undefined;

/** The trees (public/assets/json/SkillTree.json), fetched once; `null` while loading, `false` when it could not be read. */
export function useSkillTree() {
  const [tree, setTree] = useState<SkillTreeFile | null | false>(null);
  useEffect(() => {
    let cancelled = false;
    treeRequest ??= read<SkillTreeFile>("/assets/json/SkillTree.json");
    treeRequest.then(
      (file) => !cancelled && setTree(file),
      () => {
        treeRequest = undefined;
        if (!cancelled) setTree(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);
  return tree;
}

/** The skills' descriptions (SkillDesc.json), fetched the first time `wanted` is true. */
export function useSkillDescriptions(wanted: boolean) {
  const [desc, setDesc] = useState<SkillDescFile | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    descRequest ??= read<SkillDescFile>("/assets/json/SkillDesc.json");
    descRequest.then(
      (file) => !cancelled && setDesc(file),
      () => {
        descRequest = undefined;
      },
    );
    return () => {
      cancelled = true;
    };
  }, [wanted]);
  return desc;
}
