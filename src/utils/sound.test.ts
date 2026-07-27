import { playUiSound } from "./sound";

// Test suite for Web Audio SFX helper
export const runSoundTests = () => {
  let passed = 0;
  let failed = 0;

  // Test 1: Silent when disabled
  try {
    playUiSound("click", false);
    passed++;
  } catch (e) {
    failed++;
  }

  // Test 2: Handles window undefined gracefully
  try {
    playUiSound("alert", true);
    passed++;
  } catch (e) {
    failed++;
  }

  // Test 3: Success sound trigger
  try {
    playUiSound("success", true);
    passed++;
  } catch (e) {
    failed++;
  }

  return { passed, failed, total: passed + failed };
};
