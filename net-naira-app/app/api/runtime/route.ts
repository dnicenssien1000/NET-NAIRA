import {live} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(){return Response.json({live:live()},{headers:{'Cache-Control':'no-store'}})}
