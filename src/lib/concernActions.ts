"use client";
import type { Concern } from "./types";
import type { ConcernAnalysisAI } from "./schemas";
import { CATEGORY_GUIDE } from "./concernsKnowledge";
import { blobToBase64, getImage } from "./images";
import { ApiError, fetchStatus, postJSON, profileContext } from "./api";
import { useStore } from "./store";
import { dateKey } from "./utils";
import { kbConcern } from "./kb";

/** Analyze (or re-analyze) one concern. Real AI when configured; otherwise labeled category-level guidance. */
export async function analyzeConcernById(id: string, opts: { sendImage?: boolean } = {}) {
  const s = useStore.getState();
  const concern = s.concerns.find((c) => c.id === id);
  if (!concern) return;
  const { aiEnabled } = await fetchStatus();

  const demo = (reason?: string) => {
    const guide = CATEGORY_GUIDE[concern.category] ?? CATEGORY_GUIDE.other;
    // Match the user's own words against the checked tips and trend verdicts, then fill in with the category guide.
    const kb = kbConcern(`${concern.title} ${concern.description}`);
    const seen = new Set(kb.steps.map((x) => x.title));
    const found = kb.count
      ? ` חיפשנו את המילים שכתבת בספריית הטיפים ובבדיקות הטרנדים, ומצאנו ${kb.count} פריטים קשורים. הם מופיעים ראשונים בצעדים.`
      : " לא נמצאו טיפים שמתאימים בדיוק למילים שכתבת, אז זו הכוונה כללית לקטגוריה.";
    const data: ConcernAnalysisAI = {
      ...guide,
      understanding: reason
        ? `ה-AI לא היה זמין כרגע (${reason}).${found} אפשר לנתח שוב בעוד כמה דקות.`
        : `${concern.description ? `כתבת: "${concern.description.slice(0, 200)}".` : `"${concern.title}".`}${found} זה לא ניתוח AI אישי.`,
      supportiveNote: "הצעד הראשון כבר נעשה: שמת לב למה שחשוב לך.",
      realisticOutlook: kb.verdicts.length ? `מה שבדקנו בנושא: ${kb.verdicts.join(" ")}\n\n${guide.realisticOutlook}` : guide.realisticOutlook,
      steps: [...kb.steps, ...guide.steps.filter((x) => !seen.has(x.title))].slice(0, 6),
      dailyTasks: [...kb.tasks, ...guide.dailyTasks.filter((x) => !kb.tasks.some((k) => k.title === x.title))].slice(0, 3),
      videoQueries: [...new Set([`${concern.title} טיפים`, ...guide.videoQueries])].slice(0, 3),
      seeProfessional: kb.seeDoctor && !guide.seeProfessional.recommended ? { ...guide.seeProfessional, recommended: true } : guide.seeProfessional,
    };
    useStore.getState().updateConcern(id, { analysis: { source: "demo", date: dateKey(), data } });
  };

  if (!aiEnabled) {
    demo();
    return;
  }

  let image: { mediaType: "image/jpeg"; data: string } | undefined;
  if (opts.sendImage && concern.imageId) {
    const blob = await getImage(concern.imageId);
    if (blob) image = { mediaType: "image/jpeg", data: await blobToBase64(blob) };
  }
  try {
    const res = await postJSON<{ analysis: ConcernAnalysisAI }>("/api/concerns", {
      profile: profileContext(s.profile),
      title: concern.title,
      description: concern.description,
      category: concern.category,
      image,
    });
    useStore.getState().updateConcern(id, { analysis: { source: "ai", date: dateKey(), data: res.analysis } });
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0;
    if ([400, 403, 422].includes(status)) throw e;
    demo((e as Error).message);
  }
}

export function newConcern(partial: Pick<Concern, "title" | "description" | "category"> & { imageId?: string }, id: string): Concern {
  return { id, status: "new", createdAt: new Date().toISOString(), progress: [], thread: [], ...partial };
}
