/**
 * Matrix solver utilities for solving systems of linear equations
 */

import { formatStepValue } from './numberFormatter.js';

/**
 * Formats a matrix for display
 * Returns numbers that are whole as integers, decimals as decimals
 */
function formatMatrix(matrix) {
    return matrix.map(row => [...row].map(val => {
        const absVal = Math.abs(val);
        if (absVal < 1e-10) return 0;
        // Try to format and convert back to number for cleaner display
        const formatted = formatStepValue(val);
        return formatted.includes('.') ? parseFloat(formatted) : parseInt(formatted, 10);
    }));
}

/**
 * Solves a system of linear equations using Gaussian elimination with partial pivoting
 * @param {number[][]} A - Coefficient matrix (m x n)
 * @param {number[]} b - Constants vector (m x 1)
 * @returns {Object} - {solution, status, message, steps}
 */
export function solveGaussianElimination(A, b) {
    const m = A.length;
    const n = A[0].length;
    const steps = [];

    // Create augmented matrix [A|b]
    const augmented = A.map((row, i) => [...row, b[i]]);

    steps.push({
        step: 1,
        title: 'Initial Augmented Matrix [A|b]',
        matrix: formatMatrix(augmented),
        description: 'Starting matrix with coefficients and constants'
    });

    let stepNum = 2;

    // Forward elimination with partial pivoting
    for (let col = 0; col < Math.min(n, m); col++) {
        // Find pivot (largest absolute value in column)
        let maxRow = col;
        let maxVal = Math.abs(augmented[col][col]);

        for (let row = col + 1; row < m; row++) {
            if (Math.abs(augmented[row][col]) > maxVal) {
                maxVal = Math.abs(augmented[row][col]);
                maxRow = row;
            }
        }

        // Swap rows if needed
        if (maxRow !== col) {
            [augmented[col], augmented[maxRow]] = [augmented[maxRow], augmented[col]];
            steps.push({
                step: stepNum++,
                title: `Row Swap (R${col + 1} ↔ R${maxRow + 1})`,
                matrix: formatMatrix(augmented),
                description: `Swapped row ${col + 1} with row ${maxRow + 1} for better numerical stability`
            });
        }

        // Check for zero pivot
        if (Math.abs(augmented[col][col]) < 1e-10) {
            // Check if system is inconsistent
            if (Math.abs(augmented[col][n]) > 1e-10) {
                steps.push({
                    step: stepNum++,
                    title: 'Inconsistency Detected',
                    matrix: formatMatrix(augmented),
                    description: `Row ${col + 1} shows 0 = ${augmented[col][n].toFixed(4)} (contradiction)`
                });
                return {
                    solution: null,
                    status: 'no-solution',
                    message: 'System is inconsistent (no solution exists)',
                    steps: steps
                };
            }
            continue; // Skip this column (free variable)
        }

        // Eliminate below pivot
        const eliminations = [];
        for (let row = col + 1; row < m; row++) {
            const factor = augmented[row][col] / augmented[col][col];
            if (Math.abs(factor) > 1e-10) {
                eliminations.push({
                    row: row + 1,
                    pivotRow: col + 1,
                    factor: Number(factor.toFixed(4))
                });
                for (let k = col; k <= n; k++) {
                    augmented[row][k] -= factor * augmented[col][k];
                }
            }
        }

        if (eliminations.length > 0) {
            const desc = eliminations.map(e =>
                `R${e.row} → R${e.row} - (${e.factor}) × R${e.pivotRow}`
            ).join(', ');

            steps.push({
                step: stepNum++,
                title: `Elimination Step ${col + 1}`,
                matrix: formatMatrix(augmented),
                description: `Eliminating column ${col + 1}: ${desc}`
            });
        }
    }

    steps.push({
        step: stepNum++,
        title: 'Upper Triangular Form',
        matrix: formatMatrix(augmented),
        description: 'Matrix is now in upper triangular form, ready for back substitution'
    });

    // Check for inconsistent equations
    for (let i = 0; i < m; i++) {
        let allZero = true;
        for (let j = 0; j < n; j++) {
            if (Math.abs(augmented[i][j]) > 1e-10) {
                allZero = false;
                break;
            }
        }
        if (allZero && Math.abs(augmented[i][n]) > 1e-10) {
            steps.push({
                step: stepNum++,
                title: 'Inconsistency Detected',
                matrix: formatMatrix(augmented),
                description: `Row ${i + 1} shows 0 = ${augmented[i][n].toFixed(4)} (contradiction)`
            });
            return {
                solution: null,
                status: 'no-solution',
                message: 'System is inconsistent (no solution exists)',
                steps: steps
            };
        }
    }

    // Back substitution
    const solution = new Array(n).fill(0);
    const rank = Math.min(n, m);
    const backSubSteps = [];

    for (let i = rank - 1; i >= 0; i--) {
        if (Math.abs(augmented[i][i]) < 1e-10) {
            // Free variable
            continue;
        }

        let calculation = `${augmented[i][n].toFixed(4)}`;
        solution[i] = augmented[i][n];

        for (let j = i + 1; j < n; j++) {
            const term = augmented[i][j] * solution[j];
            solution[i] -= term;
            calculation += ` - (${augmented[i][j].toFixed(4)} × ${solution[j].toFixed(4)})`;
        }

        solution[i] /= augmented[i][i];
        calculation += ` = ${solution[i].toFixed(4)}`;

        backSubSteps.push({
            step: stepNum++,
            title: `Back Substitution: Solve for x${i + 1}`,
            matrix: formatMatrix(augmented),
            calculation: calculation,
            value: solution[i], // Store as-is, will be formatted in display
            description: `x${i + 1} = (${calculation.split('=')[0].trim()}) / ${augmented[i][i].toFixed(4)} = ${solution[i].toFixed(6)}`
        });
    }

    steps.push(...backSubSteps);

    // Check if system is underdetermined
    if (rank < n) {
        return {
            solution: solution,
            status: 'infinite-solutions',
            message: `System has infinite solutions (rank ${rank} < ${n} variables). Some variables are free.`,
            steps: steps
        };
    }

    return {
        solution: solution,
        status: 'unique-solution',
        message: 'System has a unique solution',
        steps: steps
    };
}

/**
 * Calculates the determinant of a square matrix
 * @param {number[][]} matrix - Square matrix (n x n)
 * @returns {number} - Determinant
 */
export function determinant(matrix) {
    const n = matrix.length;

    if (n === 1) {
        return matrix[0][0];
    }

    if (n === 2) {
        return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
    }

    let det = 0;
    for (let col = 0; col < n; col++) {
        const minor = matrix.slice(1).map(row => row.filter((_, i) => i !== col));
        det += matrix[0][col] * Math.pow(-1, col) * determinant(minor);
    }

    return det;
}

/**
 * Solves a system of linear equations using Cramer's rule
 * Only works for square systems (n x n) where det(A) ≠ 0
 * @param {number[][]} A - Coefficient matrix (n x n)
 * @param {number[]} b - Constants vector (n x 1)
 * @returns {Object} - {solution, status, message, determinant, steps}
 */
export function solveCramersRule(A, b) {
    const n = A.length;
    const steps = [];

    // Check if matrix is square
    if (n !== A[0].length) {
        return {
            solution: null,
            status: 'invalid',
            message: 'Cramer\'s rule only works for square systems (n × n matrices)',
            determinant: null,
            steps: []
        };
    }

    // Check if matrix dimensions match b
    if (n !== b.length) {
        return {
            solution: null,
            status: 'invalid',
            message: 'Matrix dimensions do not match constants vector',
            determinant: null,
            steps: []
        };
    }

    steps.push({
        step: 1,
        title: 'Original Matrix A',
        matrix: formatMatrix(A),
        description: 'Coefficient matrix A'
    });

    steps.push({
        step: 2,
        title: 'Constants Vector b',
        vector: b.map(val => Number(val.toFixed(4))),
        description: `Constants vector: b = [${b.map(val => val.toFixed(4)).join(', ')}]`
    });

    // Calculate determinant of A
    const detA = determinant(A);

    steps.push({
        step: 3,
        title: 'Calculate det(A)',
        matrix: formatMatrix(A),
        value: detA, // Store as-is, will be formatted in display
        description: `Determinant of matrix A = ${detA.toFixed(6)}`
    });

    if (Math.abs(detA) < 1e-10) {
        steps.push({
            step: 4,
            title: 'System Analysis',
            description: `det(A) = ${detA.toFixed(6)} ≈ 0. The system has no unique solution.`
        });
        return {
            solution: null,
            status: 'no-solution',
            message: `System has no unique solution. Determinant is ${detA.toFixed(10)} (approximately zero)`,
            determinant: detA,
            steps: steps
        };
    }

    // Calculate solution using Cramer's rule
    const solution = [];
    let stepNum = 4;

    for (let i = 0; i < n; i++) {
        // Create matrix with column i replaced by b
        const Ai = A.map((row, rowIdx) => {
            const newRow = [...row];
            newRow[i] = b[rowIdx];
            return newRow;
        });

        const detAi = determinant(Ai);
        solution[i] = detAi / detA;

        steps.push({
            step: stepNum++,
            title: `Calculate det(A${i + 1}) for x${i + 1}`,
            matrix: formatMatrix(Ai),
            description: `Matrix A${i + 1} is A with column ${i + 1} replaced by vector b`,
            detAi: detAi, // Store as-is, will be formatted in display
            calculation: `det(A${i + 1}) = ${detAi.toFixed(6)}`
        });

        steps.push({
            step: stepNum++,
            title: `Solve for x${i + 1}`,
            value: solution[i], // Store as-is, will be formatted in display
            calculation: `x${i + 1} = det(A${i + 1}) / det(A) = ${detAi.toFixed(6)} / ${detA.toFixed(6)} = ${solution[i].toFixed(6)}`,
            description: `Using Cramer's rule: x${i + 1} = ${solution[i].toFixed(6)}`
        });
    }

    return {
        solution: solution,
        status: 'unique-solution',
        message: 'System has a unique solution (Cramer\'s rule)',
        determinant: detA,
        steps: steps
    };
}

