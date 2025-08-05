// A basic implementation of parse_unit_size
// This would need to be more robust to fully replicate your Python function
export function parseUnitSize(name: string): [number, string] | null {
    const match = name.match(/(\d+\.?\d*)\s*(L|ml|kg|g)/i);
    if (match) {
        return [parseFloat(match[1]), match[2].toLowerCase()];
    }
    return null;
}

// Correct import using the npm specifier
import fuzzysort from "npm:fuzzysort";

// Deno equivalent of fuzzy matching using fuzzysort
export function calculateFuzzyScore(name1: string, name2: string): number {
    const result = fuzzysort.single(name1, name2);
    
    if (result) {
        // fuzzysort.single() returns a result object or null
        // The score is an integer where a perfect match is 0 and lower is better
        // We'll normalize this score to a 0-100 scale for consistency with your Python logic
        // where a higher score is better.
        // The maximum possible score is not documented, so we'll use a heuristic.
        // A simple way to get a positive, high-is-better score is to use a linear scale,
        // but this is a very rough approximation.
        // Let's assume a match with a score of -1000 is a decent lower bound.
        const maxScore = 1000;
        const normalizedScore = Math.max(0, 100 * (1 - Math.abs(result.score) / maxScore));
        return normalizedScore;
    }
    return 0; // Return 0 if no match
}