import { constants, copyFileSync, lstatSync, mkdirSync, renameSync, rmSync, unlinkSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// Serialize publishers of the same output stem, including render and build.
// Backups live on the destination volume so rollback does not copy across devices.
export function publishOutputs(stage, stem, extensions, force) {
  const directory = dirname(stem);
  mkdirSync(directory, { recursive: true });
  const transaction = join(directory, `.${basename(stem)}.publishing`);
  try {
    mkdirSync(transaction);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error(`Another or interrupted export owns ${transaction}. Check it before retrying.`);
    throw error;
  }

  const saved = [];
  const published = [];
  let keepBackups = false;
  try {
    const entries = extensions.map(ext => {
      const target = `${stem}.${ext}`;
      const existing = lstatSync(target, { throwIfNoEntry: false });
      if (existing && !existing.isFile()) throw new Error(`Expected a regular output file: ${target}`);
      if (existing && !force) throw new Error(`Output already exists: ${target}`);
      return { target, existing, source: join(stage, `diagram.${ext}`), backup: join(transaction, `previous.${ext}`) };
    });
    for (const entry of entries) {
      if (entry.existing) {
        renameSync(entry.target, entry.backup);
        saved.push(entry);
      }
      copyFileSync(entry.source, entry.target, constants.COPYFILE_EXCL);
      published.push(entry.target);
    }
  } catch (error) {
    const failures = [];
    for (const target of published.reverse()) {
      try { unlinkSync(target); } catch (failure) { failures.push(failure.message); }
    }
    for (const { target, backup } of saved.reverse()) {
      try {
        if (lstatSync(target, { throwIfNoEntry: false })) throw new Error(`Output changed during rollback: ${target}`);
        renameSync(backup, target);
      } catch (failure) { failures.push(failure.message); }
    }
    if (failures.length) {
      keepBackups = true;
      throw new Error(`${error.message}\nRollback incomplete. Inspect ${transaction}: ${failures.join(', ')}`);
    }
    throw error;
  } finally {
    if (!keepBackups) rmSync(transaction, { recursive: true, force: true });
  }
}
