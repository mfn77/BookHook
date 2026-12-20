import test from 'node:test';
import assert from 'node:assert/strict';
import { lotteryWeekStart, lotteryOptOutState, changeLotteryOptOut, runLottery, lotteryRank, checkDrawRules } from './lottery.js';

const date = iso => new Date(iso);
test('Monday 06:00 Türkiye time is the exact deadline, independent of device time zone', () => {
  const before = date('2026-12-21T05:59:59+03:00');
  const at = date('2026-12-21T06:00:00+03:00');
  assert.equal(lotteryWeekStart(before), '2026-12-14');
  assert.equal(lotteryOptOutState([],before).weekStart,'2026-12-21');
  assert.equal(lotteryWeekStart(at), '2026-12-21');
  assert.equal(lotteryOptOutState([],at).weekStart,'2026-12-28');
  assert.equal(changeLotteryOptOut([], '2026-12-21',true,at).error,'deadline');
  assert.equal(changeLotteryOptOut(['2026-12-21'], '2026-12-21',false,at).error,'deadline');
  assert.equal(lotteryOptOutState(['2026-12-21'],at).currentOptOut,true);
});
test('monthly quota is charged to the selected week and cannot be exceeded', () => {
  const first = changeLotteryOptOut([], '2026-12-07',true,date('2026-12-06T12:00:00+03:00'));
  assert.equal(first.state.remaining,1);
  const second = changeLotteryOptOut(first.weeks,'2026-12-14',true,date('2026-12-13T12:00:00+03:00'));
  assert.equal(second.state.remaining,0);
  const third = changeLotteryOptOut(second.weeks,'2026-12-21',true,date('2026-12-20T12:00:00+03:00'));
  assert.equal(third.error,'limit');
  assert.equal(lotteryOptOutState(second.weeks,date('2026-12-29T12:00:00+03:00')).remaining,2);
  assert.equal(lotteryOptOutState(second.weeks,date('2026-12-29T12:00:00+03:00')).month,'2027-01');
});
test('repeated reservations are idempotent and cancellation reclaims the allowance before deadline', () => {
  const now=date('2026-12-20T12:00:00+03:00');
  const initial=['2026-12-14'];
  const booked=changeLotteryOptOut(initial,'2026-12-21',true,now);
  assert.equal(booked.state.remaining,0);
  assert.deepEqual(changeLotteryOptOut(booked.weeks,'2026-12-21',true,now).weeks,booked.weeks);
  const cancelled=changeLotteryOptOut(booked.weeks,'2026-12-21',false,now);
  assert.equal(cancelled.state.remaining,1);
  assert.deepEqual(cancelled.weeks,initial);
  assert.equal(cancelled.state.optedOut,false);
  assert.equal(changeLotteryOptOut(initial,'2026-12-28',true,now).error,'deadline');
});
test('same week preference does not carry over and reservations count by Monday across months', () => {
  const reserved=changeLotteryOptOut([], '2027-02-01',true,date('2027-01-31T12:00:00+03:00'));
  assert.equal(reserved.state.month,'2027-02');
  assert.equal(reserved.state.remaining,1);
  const active = lotteryOptOutState(reserved.weeks,date('2027-02-01T06:00:00+03:00'));
  assert.equal(active.currentOptOut,true);
  assert.equal(active.optedOut,false);
  assert.equal(lotteryOptOutState(reserved.weeks,date('2027-02-08T06:00:00+03:00')).currentOptOut,false);
});
test('opted-out full, partial and unread members are outside both draw pools, but their stats remain intact', () => {
  const stats = [
    {uid:'giver',name:'Giver',marked:7,miss:2,read:5},
    {uid:'receiver',name:'Receiver',marked:7,miss:0,read:7},
    {uid:'exempt-giver',name:'Exempt giver',marked:7,miss:7,read:0,lotteryOptOut:true},
    {uid:'exempt-receiver',name:'Exempt receiver',marked:7,miss:0,read:7,lotteryOptOut:true},
    {uid:'exempt-pass',name:'Exempt pass',marked:7,miss:1,read:6,lotteryOptOut:true}
  ];
  const original = structuredClone(stats);
  const draw=runLottery(stats,new Set(),{},0);
  assert.equal(draw.giverCount,1);
  assert.equal(draw.safeCount,1);
  assert.deepEqual(draw.pairs,[{giverUid:'giver',giverName:'Giver',receiverUid:'receiver',receiverName:'Receiver'}]);
  assert.equal(lotteryRank(stats[3],0),null);
  assert.equal(checkDrawRules(draw,stats,{}).skippedNeverWon.filter(x=>x.reason==='opt-out').length,3);
  assert.deepEqual(stats,original);
});
test('no gifts are assigned when every member opted out; legacy inputs still work',()=>{
  const stats=[{uid:'a',name:'A',marked:7,miss:3,lotteryOptOut:true},{uid:'b',name:'B',marked:7,miss:0,lotteryOptOut:true}];
  assert.deepEqual(runLottery(stats,new Set(),{},0),{giverCount:0,safeCount:0,pairs:[]});
  assert.equal(runLottery(stats.map(({lotteryOptOut,...s})=>s),new Set(),{},0).pairs.length,1);
});
