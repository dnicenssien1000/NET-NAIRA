import 'server-only';
import {cookies} from 'next/headers';
import {isPaidMembership,type Membership} from './membership';
export async function pendingPlan(){
 const value=(await cookies()).get('nn_plan')?.value;
 return isPaidMembership(value)?value:'Starter';
}
export async function setPendingPlan(plan:Membership){
 const jar=await cookies();
 if(!isPaidMembership(plan)){jar.delete('nn_plan');return}
 jar.set('nn_plan',plan,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:3600});
}
