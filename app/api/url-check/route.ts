import { z } from 'zod';
import { router } from '@/lib/router';
import { checkUrlReachability } from '@/lib/url-check';

export const POST = router
  .route('url-check')
  .paid('0.01')
  .body(z.object({ url: z.string().min(1) }))
  .description(
    'Checks whether a URL is reachable and returns HTTP status, response time, and the final URL after redirects',
  )
  .handler(async ({ body }) => checkUrlReachability(body.url));
