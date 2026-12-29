import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  type: 'content',
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      subtitle: z.string(),
      /** One concrete result, shown in lists beside the drawing; falls back to subtitle. */
      finding: z.string().optional(),
      /** Short meta description (search results); falls back to subtitle. */
      description: z.string().max(160).optional(),
      /** Only a draft may leave the poster out. */
      poster: image().optional(),
      posterAlt: z.string().min(1).optional(),
      /** Narrower arrangement of the poster for phones. */
      posterPhone: image().optional(),
      posterCaption: z.string().optional(),
      order: z.number().int(),
      /** Drafts show up in `npm run dev` only; a build never includes them. */
      draft: z.boolean().default(false),
      role: z.string().optional(),
      team: z.string().optional(),
      timeline: z.string().optional(),
      stack: z.string().optional(),
      tldr: z
        .array(z.object({ label: z.string(), text: z.string() }))
        .max(5) // the result, then up to four points
        .optional(),
    })
    .refine((data) => data.draft || (data.poster && data.posterAlt), {
      message: 'poster and posterAlt are required unless this is a draft',
      path: ['poster'],
    }),
});

const experimentCategory = z.enum(['exper', 'design', 'develop', 'other']);
const experimentDisplay = z.enum(['inline', 'full-page']);

const experimentSchema = z
  .object({
    title: z.string(),
    description: z.string(),
    category: experimentCategory,
    display: experimentDisplay.default('inline'),
    sidebarOrder: z.number().int().optional(),
    thumbnail: z.string().optional(),
    externalUrl: z.string().url().optional(),
    featured: z.boolean().optional(),
    /** When false, hidden from /experiments index, masonry, and detail routes. */
    published: z.boolean().default(false),
    meta: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.display === 'full-page' && !data.thumbnail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'thumbnail is required when display is "full-page"',
        path: ['thumbnail'],
      });
    }
    if (data.featured && data.sidebarOrder === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'sidebarOrder is recommended when featured is true',
        path: ['sidebarOrder'],
      });
    }
  });

const experiments = defineCollection({
  loader: glob({
    base: './src/content/experiments',
    pattern: '**/*.{md,mdx}',
    ignore: ['TEMPLATE.md'],
  }),
  schema: experimentSchema,
});

export const collections = { projects, experiments };
