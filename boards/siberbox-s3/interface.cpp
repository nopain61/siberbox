#include "core/bus_HAL.h"
#include "core/powerSave.h"
#include "core/utils.h"
#include <Arduino.h>
#include <interface.h>

#if defined(TOUCH_CTRL_XPT2046)
#include "CYD28_TouchscreenR.h"
#include "hal/bright/bright.h"
#include "hal/device.h"
#include "hal/inputs/touch.h"

#define BTN_ACT LOW
#define BTN_PIN 0

extern CYD28_TouchR touch; // defined by hal/inputs/touch.cpp

static DeviceTouch touchCfg() {
    DeviceTouch cfg;
    // rotation:        0      1      2      3
    const bool swapXY[4] = {true, false, true, false};
    const bool mirrorX[4] = {true, false, false, true};
    const bool mirrorY[4] = {false, false, true, true};
    for (int i = 0; i < 4; i++) {
        cfg.SwapXY[i] = swapXY[i];
        cfg.MirrorX[i] = mirrorX[i];
        cfg.MirrorY[i] = mirrorY[i];
    }
    return cfg;
}
#endif

/***************************************************************************************
** Function name: _setup_gpio()
** Location: main.cpp
** Description:   initial setup for SiberBox-S3 (ESP32-S3-WROOM-1-N16R8)
***************************************************************************************/
void _setup_gpio() {
    bruceConfigPins.rotation = 1;

    // I2C bus (PN532 NFC + Si4713 FM Radio + expansion)
    bruceConfigPins.i2c_bus = {(gpio_num_t)8, (gpio_num_t)7}; // sda, scl

    // UART / GPS header
    bruceConfigPins.uart_bus = {(gpio_num_t)44, (gpio_num_t)43}; // rx, tx
    bruceConfigPins.gps_bus = {(gpio_num_t)44, (gpio_num_t)43};  // rx, tx

    // IR TX/RX & passive buzzer
    bruceConfigPins.irTx = 5;
    bruceConfigPins.irRx = 6;
    bruceConfigPins.rfTx = 17;
    bruceConfigPins.rfRx = 17;
    bruceConfigPins.buzzer = 4;

    // RF SPI bus (SPI2): CC1101 + NRF24L01+ share SCK=12, MISO=13, MOSI=11
    bruceConfigPins.outer_bus = {(gpio_num_t)12, (gpio_num_t)13, (gpio_num_t)11, (gpio_num_t)10};
    bruceConfigPins.PN532_bus = {(gpio_num_t)12, (gpio_num_t)13, (gpio_num_t)11, (gpio_num_t)10};
    bruceConfigPins.CC1101_bus = {
        (gpio_num_t)12, (gpio_num_t)13, (gpio_num_t)11, (gpio_num_t)10, (gpio_num_t)9, (gpio_num_t)14
    }; // sck, miso, mosi, cs, gdo0, gdo2
    bruceConfigPins.NRF24_bus = {
        (gpio_num_t)12, (gpio_num_t)13, (gpio_num_t)11, (gpio_num_t)15, (gpio_num_t)16
    }; // sck, miso, mosi, csn, ce

    // Storage / Optional Display SPI bus (SPI3): SCK=39, MISO=40, MOSI=38, SD_CS=41
    bruceConfigPins.SDCARD_bus = {
        (gpio_num_t)39, (gpio_num_t)40, (gpio_num_t)38, (gpio_num_t)41
    }; // sck, miso, mosi, cs

    // Default modules wired on SiberBox-S3 sockets
    bruceConfigPins.rfModule = CC1101_SPI_MODULE;
    bruceConfigPins.rfidModule = PN532_I2C_MODULE;

    // Keep all SPI CS pins deselected at boot
    pinMode(bruceConfigPins.CC1101_bus.cs, OUTPUT);
    pinMode(bruceConfigPins.NRF24_bus.cs, OUTPUT);
    pinMode(bruceConfigPins.SDCARD_bus.cs, OUTPUT);
    digitalWrite(bruceConfigPins.CC1101_bus.cs, HIGH);
    digitalWrite(bruceConfigPins.NRF24_bus.cs, HIGH);
    digitalWrite(bruceConfigPins.SDCARD_bus.cs, HIGH);

#if defined(TOUCH_CTRL_XPT2046)
    pinMode(XPT2046_SPI_CONFIG_CS_GPIO_NUM, OUTPUT);
    digitalWrite(XPT2046_SPI_CONFIG_CS_GPIO_NUM, HIGH);
#else
    // Headless build: launch WebUI automatically on boot
    bruceConfig.startupApp = "WebUI";
#endif

#if defined(BAT_ADC_PIN)
    analogReadResolution(12);
#endif
}

void _post_setup_gpio() {
#if defined(TOUCH_CTRL_XPT2046)
    if (!hal_touch_init(touchCfg(), 0, TFT_MOSI == CYD28_TouchR_MOSI)) {
        Serial.println("[TOUCH] XPT2046 init failed");
    }
    hal_bright_attach(TFT_BL);
    hal_bright_set(TFT_BL, 100);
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

void _setBrightness(uint8_t brightval) {
#if defined(TOUCH_CTRL_XPT2046)
    hal_bright_set(TFT_BL, brightval);
#else
    (void)brightval;
#endif
}

void InputHandler(void) {
#if defined(TOUCH_CTRL_XPT2046)
    static unsigned long lastTouch = 0;
    if (millis() - lastTouch > 200 || LongPress) {
        BruceTouchPoint t;
        if (hal_touch_read(touchCfg(), t)) {
            lastTouch = millis();
            hal_touch_apply(t);
        }
    }

    checkPowerSaveTime();
    if (digitalRead(BTN_PIN) == BTN_ACT) {
        if (!wakeUpScreen()) AnyKeyPress = true;
        SelPress = true;
        unsigned long tmp = millis();
        while ((millis() - tmp) < 200 && digitalRead(BTN_PIN) == BTN_ACT);
    }
#endif
}

void powerOff() {
    esp_sleep_enable_ext0_wakeup(GPIO_NUM_0, LOW);
    esp_deep_sleep_start();
}

void goToDeepSleep() { esp_deep_sleep_start(); }

void checkReboot() {}
