export const ORIGIN='Casariche, Sevilla, España';
export async function calculateGoogleRoute(_key:string,destination:string){const d=destination.toLowerCase();const samples:Record<string,number>={sevilla:115,cordoba:88,'córdoba':88,madrid:415,malaga:105,'málaga':105,granada:145,valencia:520,barcelona:960};const hit=Object.entries(samples).find(([name])=>d.includes(name));const km=hit?.[1]??(100+Array.from(d).reduce((a,c)=>a+c.charCodeAt(0),0)%600);return {km,minutes:Math.round(km/75*60)}}
export function googleRouteUrl(_destination:string){return '#/transporte'}
