import { z } from 'zod';

// ツール引数の定義
export const OpenPageSchema = z.object({
  url: z.string().url()
});

export const ClickSchema = z.object({
  selector: z.string()
});

export const FillSchema = z.object({
  selector: z.string(),
  value: z.string()
});

export const WaitForSchema = z.object({
  selector: z.string(),
  state: z.enum(['attached', 'detached', 'visible', 'hidden']).optional(),
  timeoutMs: z.number().positive().optional()
});

export const GetTextSchema = z.object({
  selector: z.string()
});

export const ScreenshotSchema = z.object({
  path: z.string().optional()
});

export const NavigateSchema = z.object({
  url: z.string().url()
});

// 型エクスポート
export type OpenPageArgs = z.infer<typeof OpenPageSchema>;
export type ClickArgs = z.infer<typeof ClickSchema>;
export type FillArgs = z.infer<typeof FillSchema>;
export type WaitForArgs = z.infer<typeof WaitForSchema>;
export type GetTextArgs = z.infer<typeof GetTextSchema>;
export type ScreenshotArgs = z.infer<typeof ScreenshotSchema>;
export type NavigateArgs = z.infer<typeof NavigateSchema>;