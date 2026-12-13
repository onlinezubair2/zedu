// Explicit test-only entry point for the B3.6 synthetic simulation.
// This never writes to the real collection directory and never changes the
// real OD register or collection release state.
import {
  evaluateScenario, runSimulation, REQUIRED_RECORDS, SIM_ROOT,
} from './simulation.mjs';
import { REAL_RELEASE_BLOCKED, SIM_NOTICE } from './od-data.mjs';

const args = process.argv.slice(2);
const scenarioArg = args.find((arg) => arg.startsWith('--scenario='));
const scenario = scenarioArg ? scenarioArg.split('=')[1] : 'all';
const asJson = args.includes('--json');

function printHeader() {
  console.log(SIM_NOTICE);
  console.log(`Simulation root: ${SIM_ROOT}`);
}

function scenarioResult(name) {
  const cases = {
    complete: () => evaluateScenario(),
    'missing-ethics': () => evaluateScenario({ missingRecords: ['SIM_02'] }),
    'missing-privacy': () => evaluateScenario({ missingRecords: ['SIM_03'] }),
    'missing-custodian': () => evaluateScenario({ missingRecords: ['SIM_04'] }),
    'missing-retention': () => evaluateScenario({ missingRecords: ['SIM_06'] }),
    'missing-incident': () => evaluateScenario({ missingRecords: ['SIM_07'] }),
    'missing-labeller': () => evaluateScenario({ missingRecords: ['SIM_08'] }),
    'missing-final-release': () => evaluateScenario({ missingRecords: ['SIM_12'] }),
    expired: () => evaluateScenario({ now: '2028-06-01' }),
    'external-evidence': () => evaluateScenario({ externalSyntheticEvidence: true }),
  };
  if (!cases[name]) throw new Error(`Unknown scenario: ${name}`);
  return cases[name]();
}

if (args.includes('--help')) {
  printHeader();
  console.log('Usage: node tests/corpus/synthetic-governance/simulate.mjs [--scenario=all|complete|missing-ethics|missing-privacy|missing-custodian|missing-retention|missing-incident|missing-labeller|missing-final-release|expired|external-evidence] [--json]');
  process.exit(0);
}

printHeader();
console.log(`Synthetic records: ${REQUIRED_RECORDS.length}`);
console.log(`Scenario: ${scenario}`);

if (scenario === 'all') {
  const result = runSimulation();
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Record schema: ${result.schema.ok ? 'PASS' : 'FAIL'}`);
    console.log(`Complete scenario: ${result.complete.release}`);
    console.log(`Missing-ethics scenario: ${result.missingEthics.release}`);
    console.log(`Expired scenario: ${result.expired.release}`);
    console.log(`External-evidence scenario: ${result.external.release}`);
    console.log(`Synthetic corpus rows: ${result.generated.rows}`);
    const uniqueCodes = (errors) => [...new Set(errors.map((item) => item.code))].join(', ');
    console.log(`Gate inside repo: ${result.gate.inside.ok ? 'UNEXPECTED PASS' : uniqueCodes(result.gate.inside.errors)}`);
    console.log(`Gate production external: ${result.gate.productionExternal.ok ? 'UNEXPECTED PASS' : uniqueCodes(result.gate.productionExternal.errors)}`);
    console.log(`Gate synthetic external: ${result.gate.syntheticExternal.ok ? 'PASS' : uniqueCodes(result.gate.syntheticExternal.errors)}`);
    if (result.gate.syntheticExternal.stats) {
      console.log(`Gate counts: ${result.gate.syntheticExternal.stats.total} total, ${result.gate.syntheticExternal.stats.core} core, ${result.gate.syntheticExternal.stats.degradedPhotocopy} photocopy, ${result.gate.syntheticExternal.stats.degradedTilted} tilted, ${result.gate.syntheticExternal.stats.copiers} copier`);
    }
    console.log(`Negative manifest cases: ${result.negativeManifest.map((c) => `${c.name}=${c.skipped ? 'SKIPPED' : (c.errors ?? []).join('|')}`).join('; ')}`);
    console.log(`Scoring cases: ${result.scoring.map((c) => `${c.name}=${c.error ?? `${c.correct}/${c.total}`}`).join('; ')}`);
    console.log(`Synthetic recognition: clean ${result.recognition.clean.correct}/${result.recognition.clean.total}; incomplete ${result.recognition.incomplete.correct}/${result.recognition.incomplete.total}`);
    console.log(`Real governance unchanged: ${result.unchanged ? 'YES' : 'NO'}`);
    console.log(`Real governance blocked: ${result.realAfter.ok ? 'YES' : 'NO'}`);
  }
  console.log(`FINAL ${result.finalSimulationRelease}`);
  console.log(`FINAL ${REAL_RELEASE_BLOCKED}`);
  const productionRejected = result.gate.productionExternal.ok === false
    && result.gate.productionExternal.errors.some((item) => item.code === 'CORPUS_EVIDENCE_CLASS_SYNTHETIC');
  const syntheticAccepted = result.gate.syntheticExternal.ok === true;
  const insideRejected = result.gate.inside.ok === false
    && result.gate.inside.errors.some((item) => item.code === 'CORPUS_DIR_INSIDE_REPO');
  process.exit(
    result.schema.ok && result.complete.ok && result.realAfter.ok && result.unchanged
      && productionRejected && syntheticAccepted && insideRejected ? 0 : 1,
  );
} else {
  const result = scenarioResult(scenario);
  if (asJson) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`Simulation release: ${result.release}`);
    if (result.reasons.length) console.log(`Reasons: ${result.reasons.join('; ')}`);
  }
  console.log(`FINAL ${result.release}`);
  console.log(`FINAL ${REAL_RELEASE_BLOCKED}`);
  process.exit(0);
}
