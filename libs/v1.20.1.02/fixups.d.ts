/// ES5 without Intl namespace

interface Date {
    /**
     * Converts a date and time to a string by using the current or specified locale.
     */
    toLocaleString(): string;
}

interface Date {
    /**
     * Converts a date to a string by using the current or specified locale.
     */
    toLocaleDateString(): string;

    /**
     * Converts a time to a string by using the current or specified locale.
     */
    toLocaleTimeString(): string;
}

interface Number {
    /**
     * Converts a number  to a string by using the current or specified locale.
     */
    toLocaleString(): string;
}
