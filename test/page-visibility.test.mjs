import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstPageBelow } from '../web/page-visibility.mjs'

test('visible-page tracking preserves mixed-size positions without walking the document', () => {
  let reads=0, position=0
  const bottoms=Array.from({length:10000},(_,i)=>position+=i%2 ? 810 : 540)
  const pages=bottoms.map(bottom=>({getBoundingClientRect(){reads++; return {bottom}}}))
  for(const threshold of [-50,0,bottoms[0],bottoms[526],bottoms[8999]-2,bottoms.at(-1),bottoms.at(-1)+1]){
    reads=0
    assert.equal(firstPageBelow(pages,threshold),bottoms.findIndex(bottom=>bottom>threshold))
    assert.ok(reads<=14,'10,000 pages should need at most 14 layout readings; saw '+reads)
  }
  assert.equal(firstPageBelow([],0),-1)
})
