import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("preview is not indexed",()=>assert.match(readFileSync("app/layout.tsx","utf8"),/index:false/));
test("database is not exposed",()=>assert.doesNotMatch(readFileSync("compose.yaml","utf8"),/5432:5432/));
