import {programEvent} from '../../../lib/program-event';
export const dynamic='force-dynamic';
export async function GET(){return Response.json({event:programEvent()},{headers:{'Cache-Control':'no-store'}})}
