import { describe, expect, test } from 'vitest';
import {
    calculateOrderTotal,
    calculateOrderWithDelivery
} from '../src/order-utils.js';

describe('Order utils', () => {
    test('calculates order total', () => {
        // Arrange
        const price = 100;
        const quantity = 3;

        // Act
        const result = calculateOrderTotal(price, quantity);

        // Assert
        expect(result).toBe(300);
    });

    test('adds shipping cost to order total', () => {
        // Arrange
        const total = 300;
        const shippingCost = 100;

        // Act
        const result = calculateOrderWithDelivery(total, shippingCost);

        // Assert
        expect(result).toBe(400);
    });
});
