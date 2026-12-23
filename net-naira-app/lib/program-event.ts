export function programEvent(){
 const name=process.env.PROGRAM_EVENT_NAME?.trim(),date=process.env.PROGRAM_EVENT_DATE?.trim(),action=process.env.PROGRAM_EVENT_ACTION?.trim();
 if(!name||!date||!action||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(date))return null;
 const time=Date.parse(date);if(!Number.isFinite(time)||time<=Date.now())return null;
 return {name,ends_at:new Date(time).toISOString(),action};
}
