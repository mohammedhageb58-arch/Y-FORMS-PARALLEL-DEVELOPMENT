import test from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, findConflicts, remainingCapacity } from '../src/modules/crew-planning/engine.js';
const base={id:'a',date:'2027-01-04',start:'09:00',end:'12:00',status:'Planned',course:'A320',instructorId:'i1',resourceId:'r1',resource:'Room 1',traineeIds:['c1'],capacity:4};
test('detects intersecting time windows but not adjacent sessions',()=>{
 assert.equal(overlaps(base,{...base,id:'b',start:'11:00',end:'13:00'}),true);
 assert.equal(overlaps(base,{...base,id:'c',start:'12:00',end:'13:00'}),false);
});
test('detects instructor, room and trainee double bookings',()=>{
 const conflicts=findConflicts({...base,id:'new',start:'10:00',end:'11:00'},[{...base,id:'old'}]);
 assert.deepEqual(conflicts.map(x=>x.type).sort(),['instructor','resource','trainee']);
});
test('ignores cancelled sessions and different dates',()=>{
 assert.equal(findConflicts({...base,id:'new'},[{...base,id:'old',status:'Cancelled'}]).length,0);
 assert.equal(findConflicts({...base,id:'new'},[{...base,id:'old',date:'2027-01-05'}]).length,0);
});
test('calculates remaining capacity without going negative',()=>{
 assert.equal(remainingCapacity(base),3);
 assert.equal(remainingCapacity({...base,traineeIds:['a','b','c','d','e']}),0);
});
