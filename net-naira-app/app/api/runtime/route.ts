import {live} from '../../../lib/supabase';
import {paymentsConfigured} from '../../../lib/payments';
export const dynamic='force-dynamic';
export async function GET(){return Response.json({live:live(),payments:paymentsConfigured()},{headers:{'Cache-Control':'no-store'}})}
