import { clipSeconds } from "./length";

export type Clip = { blockId: string; seconds: number; path: string; voice: string };

export interface SpeechService {
  name: string;
  speak(versionId: string, blocks: { id: string; text: string }[], voice: string): Promise<Clip[]>;
}

/** Silent placeholder audio with a realistic length per block. */
export const fakeSpeech: SpeechService = {
  name: "fake",
  async speak(versionId, blocks, voice) {
    return blocks
      .map((b) => ({ blockId: b.id, seconds: clipSeconds(b.text), path: `placeholder/${versionId}/${b.id}.wav`, voice }))
      .filter((c) => c.seconds > 0);
  },
};

export const getSpeech = (): SpeechService => fakeSpeech;
