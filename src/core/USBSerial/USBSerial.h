#ifndef BRUCE_USBSERIAL_H
#define BRUCE_USBSERIAL_H

#include "SerialDevice.h"
#include <Arduino.h>
#include <stdarg.h>
#include <stdio.h>

// Shared live ring buffer for SiberBox WebUI live terminal (/api/log)
inline void sbWebLogAppend(const char *data, size_t len);
inline String sbWebLogGet();
inline void sbWebLogClear();

namespace sb_weblog {
constexpr size_t BUF_SIZE = 4096;
inline char buf[BUF_SIZE];
inline size_t head = 0;
inline size_t count = 0;
inline portMUX_TYPE mux = portMUX_INITIALIZER_UNLOCKED;
} // namespace sb_weblog

inline void sbWebLogAppend(const char *data, size_t len) {
    if (!data || len == 0) return;
    portENTER_CRITICAL(&sb_weblog::mux);
    for (size_t i = 0; i < len; i++) {
        sb_weblog::buf[sb_weblog::head] = data[i];
        sb_weblog::head = (sb_weblog::head + 1) % sb_weblog::BUF_SIZE;
        if (sb_weblog::count < sb_weblog::BUF_SIZE) sb_weblog::count++;
    }
    portEXIT_CRITICAL(&sb_weblog::mux);
}

inline String sbWebLogGet() {
    String out;
    portENTER_CRITICAL(&sb_weblog::mux);
    size_t n = sb_weblog::count;
    if (n > 0) {
        out.reserve(n);
        size_t start = (sb_weblog::head + sb_weblog::BUF_SIZE - n) % sb_weblog::BUF_SIZE;
        for (size_t i = 0; i < n; i++) {
            out += sb_weblog::buf[(start + i) % sb_weblog::BUF_SIZE];
        }
    }
    portEXIT_CRITICAL(&sb_weblog::mux);
    return out;
}

inline void sbWebLogClear() {
    portENTER_CRITICAL(&sb_weblog::mux);
    sb_weblog::head = 0;
    sb_weblog::count = 0;
    portEXIT_CRITICAL(&sb_weblog::mux);
}

class USBSerial : public SerialDevice {
public:
    size_t println(const String &s) override {
        sbWebLogAppend(s.c_str(), s.length());
        sbWebLogAppend("\n", 1);
        return out->println(s);
    }
    size_t print(const String &s) override {
        sbWebLogAppend(s.c_str(), s.length());
        return out->print(s);
    }
    size_t print(const int n, int format) override {
        String s(n, format);
        sbWebLogAppend(s.c_str(), s.length());
        return out->print(n, format);
    }
    void vprintf(const char *fmt, va_list args) override {
        char tmp[256];
        int len = vsnprintf(tmp, sizeof(tmp), fmt, args);
        if (len > 0) {
            size_t n = (size_t)len < sizeof(tmp) ? (size_t)len : sizeof(tmp) - 1;
            sbWebLogAppend(tmp, n);
            out->write((const uint8_t *)tmp, n);
        }
    }
    size_t println() override {
        sbWebLogAppend("\n", 1);
        return out->println();
    }
    size_t println(size_t n) override {
        String s((unsigned long)n);
        sbWebLogAppend(s.c_str(), s.length());
        sbWebLogAppend("\n", 1);
        return out->println(n);
    }
    size_t println(const uint32_t n) override {
        String s((unsigned long)n);
        sbWebLogAppend(s.c_str(), s.length());
        sbWebLogAppend("\n", 1);
        return out->println(n);
    }
    size_t println(const int n, int format) override {
        String s(n, format);
        sbWebLogAppend(s.c_str(), s.length());
        sbWebLogAppend("\n", 1);
        return out->println(n, format);
    }
    String readStringUntil(char terminator) override { return out->readStringUntil(terminator); }
    void flush() override { out->flush(); }
    int available() override { return out->available(); }
    size_t write(uint8_t *str, size_t size) override {
        sbWebLogAppend((const char *)str, size);
        return out->write(str, size);
    }
    int read() override { return out->read(); }
    void setSerialOutput(Stream *in) { out = in; }
    Stream *getSerialOutput() { return out; }
    USBSerial(Stream *in = &Serial) { out = in; }
    ~USBSerial() override = default;

private:
    Stream *out;
};

#endif // BRUCE_USBSERIAL_H
