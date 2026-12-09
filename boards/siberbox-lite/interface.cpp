#include "core/bus_HAL.h"
#include "core/powerSave.h"
#include <Arduino.h>
#include <interface.h>

/***************************************************************************************
** Function name: _setup_gpio()
** Location: main.cpp
** Description:   initial setup for SiberBox-Lite (ESP32-WROOM-32, headless WebUI)
***************************************************************************************/
void _setup_gpio() {
    bruceConfigPins.rotation = 1;

    // I2C bus (PN532 NFC + optional Si4713 FM Radio)
    bruceConfigPins.i2c_bus = {(gpio_num_t)21, (gpio_num_t)22}; // sda, scl

    // UART0 (USB-UART / CH340C)
    bruceConfigPins.uart_bus = {(gpio_num_t)3, (gpio_num_t)1}; // rx, tx
    bruceConfigPins.gps_bus = {(gpio_num_t)3, (gpio_num_t)1};  // rx, tx

    // IR TX/RX, passive buzzer & aux/iButton pin
    bruceConfigPins.irTx = 26;
    bruceConfigPins.irRx = 34;
    bruceConfigPins.rfTx = 33;
    bruceConfigPins.rfRx = 33;
    bruceConfigPins.buzzer = 32;
    bruceConfigPins.iButton = 33;

    // Shared VSPI bus (SCK=18, MISO=19, MOSI=23) for SD Card, CC1101 and NRF24
    bruceConfigPins.outer_bus = {(gpio_num_t)18, (gpio_num_t)19, (gpio_num_t)23, (gpio_num_t)16};
    bruceConfigPins.PN532_bus = {(gpio_num_t)18, (gpio_num_t)19, (gpio_num_t)23, (gpio_num_t)16};
    bruceConfigPins.SDCARD_bus = {
        (gpio_num_t)18, (gpio_num_t)19, (gpio_num_t)23, (gpio_num_t)5
    }; // sck, miso, mosi, cs
    bruceConfigPins.CC1101_bus = {
        (gpio_num_t)18, (gpio_num_t)19, (gpio_num_t)23, (gpio_num_t)16, (gpio_num_t)4, (gpio_num_t)35
    }; // sck, miso, mosi, cs, gdo0, gdo2
    bruceConfigPins.NRF24_bus = {
        (gpio_num_t)18, (gpio_num_t)19, (gpio_num_t)23, (gpio_num_t)17, (gpio_num_t)25
    }; // sck, miso, mosi, csn, ce

    // Default modules wired on SiberBox-Lite sockets
    bruceConfigPins.rfModule = CC1101_SPI_MODULE;
    bruceConfigPins.rfidModule = PN532_I2C_MODULE;

    // Keep all SPI CS pins deselected at boot
    pinMode(bruceConfigPins.SDCARD_bus.cs, OUTPUT);
    pinMode(bruceConfigPins.CC1101_bus.cs, OUTPUT);
    pinMode(bruceConfigPins.NRF24_bus.cs, OUTPUT);
    digitalWrite(bruceConfigPins.SDCARD_bus.cs, HIGH);
    digitalWrite(bruceConfigPins.CC1101_bus.cs, HIGH);
    digitalWrite(bruceConfigPins.NRF24_bus.cs, HIGH);

    // Status LED on GPIO 27
    pinMode(LED, OUTPUT);
    digitalWrite(LED, HIGH);

    // Headless build: launch WebUI automatically on boot
    bruceConfig.startupApp = "WebUI";

#if defined(BAT_ADC_PIN)
    analogReadResolution(12);
#endif
}

int getBattery() {
#if defined(BAT_ADC_PIN)
    // 100k / 100k voltage divider -> VBAT = 2 * V_adc
    int mv = (int)analogReadMilliVolts(BAT_ADC_PIN) * 2;
    if (mv < 2500) return 100; // USB powered with no battery connected
    int percent = (mv - 3300) * 100 / (4200 - 3300);
    if (percent < 1) return 1;
    if (percent > 100) return 100;
    return percent;
#else
    return 100;
#endif
}

void _setBrightness(uint8_t brightval) { (void)brightval; }

void InputHandler(void) {}

void powerOff() {
    esp_sleep_enable_ext0_wakeup(GPIO_NUM_0, LOW);
    esp_deep_sleep_start();
}

void goToDeepSleep() { esp_deep_sleep_start(); }

void checkReboot() {}
