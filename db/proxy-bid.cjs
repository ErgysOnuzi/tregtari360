'use strict';
// Integer cents only. The caller serializes competing writes and persists the resulting bid.
function resolveBid({top,incumbentMax,challenger,maximum,step,starting,automatic}){
  const minimum=top?top.amount+step:starting;
  if(top&&top.buyer===challenger&&automatic)return {buyer:top.buyer,amount:top.amount,changed:false};
  if(!top)return {buyer:challenger,amount:automatic?starting:maximum,changed:true};
  if(top.buyer===challenger)return {buyer:challenger,amount:maximum,changed:true};
  const cap=Math.max(top.amount,incumbentMax||0);
  if(maximum<=cap)return {buyer:top.buyer,amount:Math.min(cap,maximum+step),changed:true};
  return {buyer:challenger,amount:automatic?Math.min(maximum,Math.max(minimum,cap+step)):maximum,changed:true};
}
module.exports={resolveBid};
