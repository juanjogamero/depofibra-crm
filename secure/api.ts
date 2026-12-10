export {request,ApiError} from './showcase-api';
export type Role='direccion'|'oficina';
export type Identity={username:string;role:Role};
export const CHANNELS=['Web','WhatsApp','Wallapop','Facebook Marketplace','Facebook','Instagram','Teléfono','Correo electrónico','Recomendación','Otro'] as const;
export const STATUSES=['Nueva','Cualificación','Por presupuestar','Seguimiento','Perdida'] as const;
export type Channel=typeof CHANNELS[number];
export type Status=typeof STATUSES[number];
export type Opportunity={id:string;name:string;channel:Channel;contact:string;alias:string;conversation:string;product:string;capacity:string;destination:string;status:Status;nextAction:string;nextDate:string|null;message:string;lostReason:string;version:number;createdAt:string;receivedAt:string;updatedAt:string};
