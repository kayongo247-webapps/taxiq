import { authedGet, ClientError } from '@/lib/api/handler';
import { generateMaterials, type MaterialCountry } from '@/lib/data/studyMaterials';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_COUNTRIES: MaterialCountry[] = ['Rwanda', 'Kenya', 'Uganda', 'Tanzania'];

/**
 * GET /api/study-materials?code=F2.4&country=Rwanda
 *
 * Generates the 3 material types for one paper+country on request — nothing
 * is pre-stored. 2 queries (the paper, then the material-type catalog).
 *
 * Throws ClientError rather than returning a Response directly: authedGet's
 * callback contract is "return the data, or throw" — it wraps whatever the
 * callback returns in a 200 JSON envelope itself, so returning a NextResponse
 * from inside here would double-wrap it into a broken body.
 */
export const GET = authedGet(async (_user, request) => {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const countryRaw = searchParams.get('country') ?? 'Rwanda';

  if (!code) throw new ClientError('code is required');
  if (!VALID_COUNTRIES.includes(countryRaw as MaterialCountry)) {
    throw new ClientError(`country must be one of: ${VALID_COUNTRIES.join(', ')}`);
  }

  const result = await generateMaterials(code, countryRaw as MaterialCountry);
  if (!result) throw new ClientError('Paper not found', 404);
  return result;
});
