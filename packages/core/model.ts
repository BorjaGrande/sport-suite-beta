export const VERSION='0.1.0-alpha.2';
export const SCHEMA_VERSION=1 as const;
export type SportCode='crossfit'|'rugby';
export type UUID=string;
export type BlockType='mobility'|'warmup'|'strength'|'skill'|'wod'|'accessory'|'power'|'conditioning'|'technical'|'tactical'|'contact'|'recovery'|'cooldown'|'other';
export type Unit='reps'|'sets'|'m'|'s'|'kg'|'percent_1rm'|'rpe'|'W'|'s/km'|'s/100m';
export interface Quantity {value:number;unit:Unit}
export interface Activity {id:UUID;position:number;name:string;movement_code?:string;quantities:Quantity[];notes?:string;rest_s?:number}
export type TimerConfig={mode:'amrap';duration_s:number}|{mode:'fortime';cap_s:number;target_rounds?:number}|{mode:'emom';intervals:number;interval_s:number}|{mode:'tabata';blocks:number;rounds_per_block:number;work_s:number;rest_s:number;between_blocks_s:number};
export interface Block {id:UUID;position:number;type:BlockType;duration_s:number|null;profile_version:1;activities:Activity[];timer?:TimerConfig}
export interface Organization {id:UUID;tenant_id:UUID;name:string;kind:'demo';timezone:string;data_class:'synthetic'}
export interface Program {id:UUID;tenant_id:UUID;name:string;sport_code:SportCode;objective:string;archived?:boolean;version?:number}
export interface Session {id:UUID;tenant_id:UUID;program_id:UUID;local_date:string;current_revision_id:UUID;status:'draft'|'published'|'archived'}
export interface Revision {id:UUID;tenant_id:UUID;session_id:UUID;number:number;title:string;objective:string;sport_code:SportCode;state:'draft'|'published'|'archived';local_date?:string;program_id?:UUID;program_name?:string;created_at:string;reason:string;blocks:Block[]}
export interface DomainEvent {event_id:UUID;schema_version:1;tenant_id:UUID;aggregate_type:'session'|'program';aggregate_id:UUID;aggregate_version:number;event_type:'session.created'|'session.updated'|'session.published'|'session.archived'|'session.restored'|'program.created'|'program.updated'|'program.archived'|'program.restored';occurred_at:string;recorded_at:string;source:'planner';data_class:'synthetic';payload:{revision_id?:UUID}}
export interface DraftInput {tenant_id:UUID;program_id:UUID;local_date:string;title:string;objective:string;blocks:Block[]}
export const uuid=()=>crypto.randomUUID();
export const isUUID=(v:unknown):v is UUID=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export function isCivilDate(s:string):boolean {if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))return false;const d=new Date(s+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;}
export function todayInZone(zone:string,now=new Date()):string {const p=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const part=(t:string)=>p.find(x=>x.type===t)?.value;return `${part('year')}-${part('month')}-${part('day')}`;}
export function addDays(s:string,n:number):string {if(!isCivilDate(s)||!Number.isInteger(n))throw Error('Fecha inválida');const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function weekOf(s:string):{start:string;end:string;year:number;week:number} {if(!isCivilDate(s))throw Error('Fecha inválida');const d=new Date(s+'T12:00:00Z');const monday=addDays(s,-((d.getUTCDay()+6)%7));const thursday=addDays(monday,3);const year=Number(thursday.slice(0,4));const jan4Date=`${String(year).padStart(4,'0')}-01-04`;const jan4=new Date(jan4Date+'T12:00:00Z');const first=addDays(jan4Date,-((jan4.getUTCDay()+6)%7));return {start:monday,end:addDays(monday,6),year,week:1+Math.round((Date.parse(monday)-Date.parse(first))/604800000)};}
export function monthDays(s:string):string[]{if(!isCivilDate(s))throw Error('Fecha inválida');const first=s.slice(0,7)+'-01';const start=weekOf(first).start;const d=new Date(first+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);const last=addDays(d.toISOString().slice(0,10),-1);const end=weekOf(last).end;const result:string[]=[];for(let day=start;day<=end;day=addDays(day,1))result.push(day);return result;}
export function moveMonth(s:string,n:number):string{if(!isCivilDate(s)||!Number.isInteger(n))throw Error('Fecha inválida');const d=new Date(s.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);const first=d.toISOString().slice(0,10);const last=new Date(d);last.setUTCMonth(last.getUTCMonth()+1);last.setUTCDate(0);return first.slice(0,8)+String(Math.min(Number(s.slice(8)),last.getUTCDate())).padStart(2,'0');}
