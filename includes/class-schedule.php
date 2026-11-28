<?php
if (!defined('ABSPATH')) exit;
/** Interpret saved local dates in the WordPress site timezone, not PHP or browser time. */
final class NOTICECRAFT_Schedule {
    public static function timestamp($value) {
        if (!is_string($value) || $value === '') return null;
        $date = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $value, wp_timezone());
        if (!$date || $date->format('Y-m-d\TH:i') !== $value) return false;
        return $date->getTimestamp();
    }
    public static function valid($options) {
        $start = self::timestamp($options['start'] ?? '');
        $end = self::timestamp($options['end'] ?? '');
        return $start !== false && $end !== false && ($start === null || $end === null || $end >= $start);
    }
    public static function status($options, $now = null) {
        if (!self::valid($options)) return 'Invalid schedule';
        $now = $now ?? current_datetime()->getTimestamp();
        $start = self::timestamp($options['start'] ?? '');
        $end = self::timestamp($options['end'] ?? '');
        if ($end !== null && $now >= $end) return 'Expired';
        if ($start !== null && $now < $start) return 'Scheduled';
        return 'Active';
    }
}
