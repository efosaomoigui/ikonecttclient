import {test} from 'node:test';
import assert from 'node:assert/strict';
import {locationDisplayName} from '../shared/location-display.js';
test('coverage labels use readable case while preserving acronyms, phases and punctuation',()=>{
 for(const [source,expected]of [['lEkKi gaRDENS PHASE 2','Lekki Gardens Phase 2'],['IKEJA GRA','Ikeja GRA'],['VGC ESTATE','VGC Estate'],['  lekki   phase ii ','Lekki Phase II'],["O'NEILL-COURT 12A","O'Neill-Court 12A"],['CITY OF DAVID','City of David']])assert.equal(locationDisplayName(source),expected);
});
