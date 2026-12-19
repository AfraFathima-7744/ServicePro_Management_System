// Runs a job in the background, one at a time, and not more often than every `gapMs`.
// The caller never waits for it.
const backgroundJob = (job, gapMs = 15000, name = "job") => {
  let running = null;
  let lastFinished = 0;

  return () => {
    if (running || Date.now() - lastFinished < gapMs) return running;

    running = Promise.resolve()
      .then(job)
      .catch((err) => console.error(`Background ${name} failed:`, err.message))
      .finally(() => {
        lastFinished = Date.now();
        running = null;
      });

    return running;
  };
};

module.exports = backgroundJob;