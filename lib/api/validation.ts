import { GraphQLError } from 'graphql';

export const badInput = (message: string) =>
    new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });

export const requireId = (value: unknown, field = 'id'): number => {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
        throw badInput(`\`${field}\` must be a positive integer.`);
    }
    return id;
};

export const requireText = (value: string | null | undefined, field: string): string => {
    const text = value?.trim();
    if (!text) {
        throw badInput(`\`${field}\` is required.`);
    }
    return text;
};
