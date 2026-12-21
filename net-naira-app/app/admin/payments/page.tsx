import Link from 'next/link';
import {redirect} from 'next/navigation';
import {accessToken,currentUser} from '../../../lib/supabase';
import {paymentDiagnostics} from '../../../lib/payment-diagnostics';
export const dynamic='force-dynamic';
export default async function PaymentSetup(){
 const token=await accessToken(),user=await currentUser(token);
 if(!user||user.app_metadata?.role!=='admin')redirect('/admin');
 const checks=await paymentDiagnostics();
 return <main className="app-content"><Link className="sub-link" href="/admin">Back to administration</Link>
 <div className="page-header"><div className="eyeline">ADMINISTRATION</div><h1>Payment setup</h1><p>Read-only checks for checkout configuration. No payment is created.</p></div>
 <section className="panel"><div className="panel-head"><h2>Connection checks</h2></div>{checks.map(c=><div className="report-list" key={c.name}><div><strong>{c.name} · {c.state==='ok'?'Ready':c.state==='error'?'Needs attention':'Check'}</strong><p>{c.detail}</p></div></div>)}</section>
 <p>These checks do not verify a completed payment or webhook delivery. Test a payment in Flutterwave test mode before going live.</p>
 </main>;
}
