import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { ProcessedPhoto, Submission, WinnerResult } from "@/lib/types";

export interface Repository {
  listResultsByPhone(phone: string): Promise<WinnerResult[]>;
  getResultForPhone(resultId: string, phone: string): Promise<WinnerResult | null>;
  listAllResults(): Promise<WinnerResult[]>;
  getSubmission(resultId: string): Promise<Submission | null>;
  listSubmissions(): Promise<Submission[]>;
  saveSubmission(input: { result: WinnerResult; verifiedPhone: string; uploaderName: string; note: string; photos: ProcessedPhoto[] }): Promise<Submission>;
  updateStatus(resultId: string, status: Submission["status"]): Promise<void>;
  getFile(filePath: string): Promise<Buffer>;
  logOtp(phoneHash: string, ipHash: string, action: string): Promise<void>;
  countOtp(phoneHash: string, ipHash: string, sinceIso: string): Promise<{ phone: number; ip: number }>;
}

const root = process.cwd();
const dataDir = path.join(root, "local-data");
const uploadDir = path.join(dataDir, "uploads");
const submissionPath = path.join(dataDir, "submissions.json");

class LocalRepository implements Repository {
  private async registry(): Promise<WinnerResult[]> {
    const raw = await fs.readFile(path.join(root, env.localRegistryPath), "utf8");
    return JSON.parse(raw) as WinnerResult[];
  }
  private async submissions(): Promise<Submission[]> {
    try { return JSON.parse(await fs.readFile(submissionPath, "utf8")); } catch { return []; }
  }
  async listResultsByPhone(phone: string) { return (await this.registry()).filter(r => r.isActive && r.primaryMobileE164 === phone); }
  async getResultForPhone(resultId: string, phone: string) { return (await this.registry()).find(r => r.resultId === resultId && r.isActive && r.primaryMobileE164 === phone) || null; }
  async listAllResults() { return this.registry(); }
  async getSubmission(resultId: string) { return (await this.submissions()).find(s => s.resultId === resultId) || null; }
  async listSubmissions() { return this.submissions(); }
  async saveSubmission({ result, verifiedPhone, uploaderName, note, photos }: { result: WinnerResult; verifiedPhone: string; uploaderName: string; note: string; photos: ProcessedPhoto[] }) {
    await fs.mkdir(uploadDir, { recursive: true }); const all = await this.submissions(); const old = all.find(s => s.resultId === result.resultId);
    const revision = old ? old.revision + 1 : 1; const now = new Date().toISOString();
    const storedPhotos=[];
    for (const photo of photos) {
      const stem=`${result.resultId}/r${revision}/member_${photo.participantIndex+1}`;
      const originalPath=`${stem}_original.jpg`, printPath=`${stem}_print.jpg`;
      await fs.mkdir(path.dirname(path.join(uploadDir,originalPath)),{recursive:true});
      await fs.writeFile(path.join(uploadDir,originalPath),photo.originalBytes); await fs.writeFile(path.join(uploadDir,printPath),photo.printBytes);
      storedPhotos.push({ participantIndex: photo.participantIndex, participantName: photo.participantName, originalPath, printPath, sha256: photo.sha256, perceptualHash: photo.perceptualHash, width: photo.width, height: photo.height });
    }
    const submission: Submission={ resultId:result.resultId, submissionId:old?.submissionId || `GROC-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`, revision, firstSubmittedAt:old?.firstSubmittedAt || now, submittedAt:now, status:"Received", verifiedPhone, uploaderName, note, consentAt:now, photos:storedPhotos };
    const next=all.filter(s=>s.resultId!==result.resultId); next.push(submission); await fs.mkdir(dataDir,{recursive:true}); await fs.writeFile(submissionPath,JSON.stringify(next,null,2)); return submission;
  }
  async updateStatus(resultId: string, status: Submission["status"]) { const all=await this.submissions(); const s=all.find(x=>x.resultId===resultId); if(!s) throw new Error("Submission not found"); s.status=status; await fs.mkdir(dataDir,{recursive:true}); await fs.writeFile(submissionPath,JSON.stringify(all,null,2)); }
  async getFile(filePath: string) { return fs.readFile(path.join(uploadDir,filePath)); }
  async logOtp(phoneHash:string,ipHash:string,action:string){ const p=path.join(dataDir,"otp-audit.json"); let a:any[]=[]; try{a=JSON.parse(await fs.readFile(p,"utf8"));}catch{} a.push({phoneHash,ipHash,action,createdAt:new Date().toISOString()}); await fs.mkdir(dataDir,{recursive:true}); await fs.writeFile(p,JSON.stringify(a.slice(-1000),null,2)); }
  async countOtp(phoneHash:string,ipHash:string,sinceIso:string){ const p=path.join(dataDir,"otp-audit.json"); let a:any[]=[]; try{a=JSON.parse(await fs.readFile(p,"utf8"));}catch{} const recent=a.filter(x=>x.action==="requested"&&x.createdAt>=sinceIso); return {phone:recent.filter(x=>x.phoneHash===phoneHash).length,ip:recent.filter(x=>x.ipHash===ipHash).length}; }
}

function mapResult(row: any): WinnerResult { return { resultId:row.result_id, category:row.category, event:row.event, eventType:row.event_type, position:row.position, participants:row.participants||[], guardians:row.guardians||[], primaryMobileE164:row.primary_mobile_e164, requiredPhotoCount:row.required_photo_count, isActive:row.is_active, sourceRow:row.source_row }; }
function mapSubmission(row:any, photos:any[]):Submission { return { resultId:row.result_id, submissionId:row.submission_id, revision:row.revision, firstSubmittedAt:row.first_submitted_at, submittedAt:row.submitted_at, status:row.status, verifiedPhone:row.verified_phone, uploaderName:row.uploader_name, note:row.note||"", consentAt:row.consent_at, photos:photos.map(p=>({participantIndex:p.participant_index,participantName:p.participant_name,originalPath:p.original_path,printPath:p.print_path,sha256:p.sha256,perceptualHash:p.perceptual_hash,width:p.width,height:p.height})) }; }
class SupabaseRepository implements Repository {
  private client: SupabaseClient;
  constructor(){ if(!env.supabaseUrl||!env.supabaseServiceRoleKey) throw new Error("Supabase credentials missing"); this.client=createClient(env.supabaseUrl,env.supabaseServiceRoleKey,{auth:{persistSession:false}}); }
  async listResultsByPhone(phone:string){ const {data,error}=await this.client.from("winner_results").select("*").eq("primary_mobile_e164",phone).eq("is_active",true).order("result_id"); if(error) throw error; return (data||[]).map(mapResult); }
  async getResultForPhone(resultId:string,phone:string){ const {data,error}=await this.client.from("winner_results").select("*").eq("result_id",resultId).eq("primary_mobile_e164",phone).eq("is_active",true).maybeSingle(); if(error) throw error; return data?mapResult(data):null; }
  async listAllResults(){ const {data,error}=await this.client.from("winner_results").select("*").order("result_id"); if(error) throw error; return (data||[]).map(mapResult); }
  async getSubmission(resultId:string){ const {data,error}=await this.client.from("trophy_submissions").select("*, submission_photos(*)").eq("result_id",resultId).maybeSingle(); if(error) throw error; return data?mapSubmission(data,data.submission_photos||[]):null; }
  async listSubmissions(){ const {data,error}=await this.client.from("trophy_submissions").select("*, submission_photos(*)").order("submitted_at",{ascending:false}); if(error) throw error; return (data||[]).map(x=>mapSubmission(x,x.submission_photos||[])); }
  async saveSubmission({result,verifiedPhone,uploaderName,note,photos}:{result:WinnerResult;verifiedPhone:string;uploaderName:string;note:string;photos:ProcessedPhoto[]}){
    const old=await this.getSubmission(result.resultId); const revision=old?old.revision+1:1; const now=new Date().toISOString(); const submissionId=old?.submissionId||`GROC-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const stored:any[]=[]; const bucket=this.client.storage.from(env.supabaseBucket);
    for(const photo of photos){ const stem=`${result.resultId}/r${revision}/member_${photo.participantIndex+1}`; const originalPath=`${stem}_original.jpg`,printPath=`${stem}_print.jpg`; for(const [p,b] of [[originalPath,photo.originalBytes],[printPath,photo.printBytes]] as const){ const {error}=await bucket.upload(p,b,{contentType:"image/jpeg",upsert:true}); if(error) throw error; } stored.push({result_id:result.resultId,participant_index:photo.participantIndex,participant_name:photo.participantName,original_path:originalPath,print_path:printPath,sha256:photo.sha256,perceptual_hash:photo.perceptualHash,width:photo.width,height:photo.height}); }
    const row={result_id:result.resultId,submission_id:submissionId,revision,first_submitted_at:old?.firstSubmittedAt||now,submitted_at:now,status:"Received",verified_phone:verifiedPhone,uploader_name:uploaderName,note,consent_at:now};
    const {error}=await this.client.from("trophy_submissions").upsert(row,{onConflict:"result_id"}); if(error) throw error;
    await this.client.from("submission_photos").delete().eq("result_id",result.resultId); const inserted=await this.client.from("submission_photos").insert(stored); if(inserted.error) throw inserted.error;
    return (await this.getSubmission(result.resultId))!;
  }
  async updateStatus(resultId:string,status:Submission["status"]){ const {error}=await this.client.from("trophy_submissions").update({status}).eq("result_id",resultId); if(error) throw error; }
  async getFile(filePath:string){ const {data,error}=await this.client.storage.from(env.supabaseBucket).download(filePath); if(error) throw error; return Buffer.from(await data.arrayBuffer()); }
  async logOtp(phoneHash:string,ipHash:string,action:string){ const {error}=await this.client.from("otp_audit").insert({phone_hash:phoneHash,ip_hash:ipHash,action}); if(error) throw error; }
  async countOtp(phoneHash:string,ipHash:string,sinceIso:string){ const p=await this.client.from("otp_audit").select("id",{count:"exact",head:true}).eq("phone_hash",phoneHash).eq("action","requested").gte("created_at",sinceIso); const i=await this.client.from("otp_audit").select("id",{count:"exact",head:true}).eq("ip_hash",ipHash).eq("action","requested").gte("created_at",sinceIso); if(p.error)throw p.error;if(i.error)throw i.error;return{phone:p.count||0,ip:i.count||0}; }
}
let singleton:Repository|undefined;
export function repository():Repository { if(!singleton) singleton=env.dataBackend==="supabase"?new SupabaseRepository():new LocalRepository(); return singleton; }
