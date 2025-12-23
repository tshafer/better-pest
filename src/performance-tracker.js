const vscode = require('vscode');

/**
 * Performance tracker - tracks test execution times
 */
class PerformanceTracker {
    constructor() {
        this.executionTimes = new Map(); // filePath -> [times]
        this.slowTestThreshold = 1000; // 1 second
    }

    /**
     * Records execution time for a test
     */
    recordTime(filePath, durationMs) {
        if (!this.executionTimes.has(filePath)) {
            this.executionTimes.set(filePath, []);
        }

        const times = this.executionTimes.get(filePath);
        times.push({
            duration: durationMs,
            timestamp: Date.now()
        });

        // Keep only last 10 runs
        if (times.length > 10) {
            times.shift();
        }
    }

    /**
     * Gets average execution time for a test
     */
    getAverageTime(filePath) {
        const times = this.executionTimes.get(filePath);
        if (!times || times.length === 0) {
            return null;
        }

        const sum = times.reduce((acc, t) => acc + t.duration, 0);
        return sum / times.length;
    }

    /**
     * Gets slow tests
     */
    getSlowTests(threshold = null) {
        const thresholdMs = threshold || this.slowTestThreshold;
        const slow = [];

        for (const [filePath, times] of this.executionTimes.entries()) {
            const avg = this.getAverageTime(filePath);
            if (avg && avg > thresholdMs) {
                slow.push({
                    filePath,
                    averageTime: avg,
                    lastTime: times[times.length - 1].duration
                });
            }
        }

        return slow.sort((a, b) => b.averageTime - a.averageTime);
    }

    /**
     * Formats duration for display
     */
    static formatDuration(ms) {
        if (ms < 1000) {
            return `${Math.round(ms)}ms`;
        }
        return `${(ms / 1000).toFixed(2)}s`;
    }
}

module.exports = PerformanceTracker;

