export type Membership='Starter'|'Standard'|'Premium';
export const isMembership=(v:unknown):v is Membership=>v==='Starter'||v==='Standard'||v==='Premium';
export const isPaidMembership=(v:unknown):v is 'Standard'|'Premium'=>v==='Standard'||v==='Premium';
export const membershipOptions=[
 {name:'Starter' as const,price:'Free',description:'Build your financial awareness foundation.'},
 {name:'Standard' as const,price:'₦2,500',description:'Practise applying financial concepts.'},
 {name:'Premium' as const,price:'₦5,000',description:'Explore advanced financial learning.'}
];
