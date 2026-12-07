"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUpDown, Calculator } from "lucide-react";
import NumberFlow from "@number-flow/react";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { TwoPane } from "@/components/shared/TwoPane";

interface ConversionUnit {
  name: string;
  factor: number;
  symbol: string;
}

interface ConversionCategory {
  name: string;
  units: ConversionUnit[];
}

const conversionCategories: ConversionCategory[] = [
  {
    name: "Length",
    units: [
      { name: "Millimeter", factor: 0.001, symbol: "mm" },
      { name: "Centimeter", factor: 0.01, symbol: "cm" },
      { name: "Meter", factor: 1, symbol: "m" },
      { name: "Kilometer", factor: 1000, symbol: "km" },
      { name: "Inch", factor: 0.0254, symbol: "in" },
      { name: "Foot", factor: 0.3048, symbol: "ft" },
      { name: "Yard", factor: 0.9144, symbol: "yd" },
      { name: "Mile", factor: 1609.344, symbol: "mi" },
    ],
  },
  {
    name: "Weight",
    units: [
      { name: "Milligram", factor: 0.001, symbol: "mg" },
      { name: "Gram", factor: 1, symbol: "g" },
      { name: "Kilogram", factor: 1000, symbol: "kg" },
      { name: "Ounce", factor: 28.3495, symbol: "oz" },
      { name: "Pound", factor: 453.592, symbol: "lb" },
      { name: "Stone", factor: 6350.29, symbol: "st" },
      { name: "Ton (Metric)", factor: 1000000, symbol: "t" },
      { name: "Ton (US)", factor: 907185, symbol: "ton" },
    ],
  },
  {
    name: "Temperature",
    units: [
      { name: "Celsius", factor: 1, symbol: "°C" },
      { name: "Fahrenheit", factor: 1, symbol: "°F" },
      { name: "Kelvin", factor: 1, symbol: "K" },
    ],
  },
  {
    name: "Area",
    units: [
      { name: "Square Millimeter", factor: 0.000001, symbol: "mm²" },
      { name: "Square Centimeter", factor: 0.0001, symbol: "cm²" },
      { name: "Square Meter", factor: 1, symbol: "m²" },
      { name: "Square Kilometer", factor: 1000000, symbol: "km²" },
      { name: "Square Inch", factor: 0.00064516, symbol: "in²" },
      { name: "Square Foot", factor: 0.092903, symbol: "ft²" },
      { name: "Square Yard", factor: 0.836127, symbol: "yd²" },
      { name: "Acre", factor: 4046.86, symbol: "ac" },
      { name: "Hectare", factor: 10000, symbol: "ha" },
    ],
  },
  {
    name: "Volume",
    units: [
      { name: "Milliliter", factor: 0.001, symbol: "ml" },
      { name: "Liter", factor: 1, symbol: "l" },
      { name: "Cubic Meter", factor: 1000, symbol: "m³" },
      { name: "Fluid Ounce (US)", factor: 0.0295735, symbol: "fl oz" },
      { name: "Cup (US)", factor: 0.236588, symbol: "cup" },
      { name: "Pint (US)", factor: 0.473176, symbol: "pt" },
      { name: "Quart (US)", factor: 0.946353, symbol: "qt" },
      { name: "Gallon (US)", factor: 3.78541, symbol: "gal" },
      { name: "Cubic Inch", factor: 0.0163871, symbol: "in³" },
      { name: "Cubic Foot", factor: 28.3168, symbol: "ft³" },
    ],
  },
  {
    name: "Speed",
    units: [
      { name: "Meter per Second", factor: 1, symbol: "m/s" },
      { name: "Kilometer per Hour", factor: 0.277778, symbol: "km/h" },
      { name: "Mile per Hour", factor: 0.44704, symbol: "mph" },
      { name: "Foot per Second", factor: 0.3048, symbol: "ft/s" },
      { name: "Knot", factor: 0.514444, symbol: "kn" },
    ],
  },
];

export default function UnitConverter() {
  const t = useTranslations("Tools.UnitConverter");
  const tc = useTranslations("ToolsConfig");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tAny = t as any;
  const unitKey = (name: string) => name.replace(/[^A-Za-z]+/g, "_").replace(/^_+|_+$/g, "");
  const uName = (name: string): string => {
    const k = `unitNames.${unitKey(name)}`;
    return t.has(k as never) ? tAny(k) : name;
  };
  const uSym = (name: string, fallback: string): string => {
    const k = `unitSymbols.${unitKey(name)}`;
    return t.has(k as never) ? tAny(k) : fallback;
  };
  const sym = (u: ConversionUnit) => uSym(u.name, u.symbol);
  const symOf = (name: string) => {
    for (const c of conversionCategories) {
      const u = c.units.find((x) => x.name === name);
      if (u) return sym(u);
    }
    return name;
  };
  const [activeCategory, setActiveCategory] = useState("Length");
  const [fromUnit, setFromUnit] = useState("Meter");
  const [toUnit, setToUnit] = useState("Kilometer");
  const [fromValue, setFromValue] = useState("");
  const [toValue, setToValue] = useState("");

  const currentCategory = conversionCategories.find(
    (cat) => cat.name === activeCategory
  );
  const fromUnitData = currentCategory?.units.find(
    (unit) => unit.name === fromUnit
  );
  const toUnitData = currentCategory?.units.find(
    (unit) => unit.name === toUnit
  );

  const convertValue = (
    value: number,
    from: ConversionUnit,
    to: ConversionUnit
  ): number => {
    if (activeCategory === "Temperature") {
      return convertTemperature(value, from.name, to.name);
    }

    // Convert to base unit, then to target unit
    const baseValue = value * from.factor;
    return baseValue / to.factor;
  };

  const convertTemperature = (
    value: number,
    from: string,
    to: string
  ): number => {
    let celsius: number;

    // Convert to Celsius first
    switch (from) {
      case "Celsius":
        celsius = value;
        break;
      case "Fahrenheit":
        celsius = ((value - 32) * 5) / 9;
        break;
      case "Kelvin":
        celsius = value - 273.15;
        break;
      default:
        celsius = value;
    }

    // Convert from Celsius to target
    switch (to) {
      case "Celsius":
        return celsius;
      case "Fahrenheit":
        return (celsius * 9) / 5 + 32;
      case "Kelvin":
        return celsius + 273.15;
      default:
        return celsius;
    }
  };

  const handleFromValueChange = (value: string) => {
    setFromValue(value);

    if (value === "" || !fromUnitData || !toUnitData) {
      setToValue("");
      return;
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      setToValue("");
      return;
    }

    const converted = convertValue(numValue, fromUnitData, toUnitData);
    setToValue(converted.toFixed(6).replace(/\.?0+$/, ""));
  };

  const handleToValueChange = (value: string) => {
    setToValue(value);

    if (value === "" || !fromUnitData || !toUnitData) {
      setFromValue("");
      return;
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      setFromValue("");
      return;
    }

    const converted = convertValue(numValue, toUnitData, fromUnitData);
    setFromValue(converted.toFixed(6).replace(/\.?0+$/, ""));
  };

  const handleSwapUnits = () => {
    const tempUnit = fromUnit;
    const tempValue = fromValue;

    setFromUnit(toUnit);
    setToUnit(tempUnit);
    setFromValue(toValue);
    setToValue(tempValue);
  };

  const handleClear = () => {
    setFromValue("");
    setToValue("");
  };

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    const categoryData = conversionCategories.find(
      (cat) => cat.name === category
    );
    if (categoryData) {
      setFromUnit(categoryData.units[0].name);
      setToUnit(categoryData.units[1]?.name || categoryData.units[0].name);
    }
    setFromValue("");
    setToValue("");
  };

  const handleFromUnitChange = (unit: string) => {
    setFromUnit(unit);
    // Recalculate if there's a value
    if (fromValue && fromUnitData && toUnitData) {
      const numValue = parseFloat(fromValue);
      if (!isNaN(numValue)) {
        const newFromUnitData = currentCategory?.units.find(
          (u) => u.name === unit
        );
        if (newFromUnitData) {
          const converted = convertValue(numValue, newFromUnitData, toUnitData);
          setToValue(converted.toFixed(6).replace(/\.?0+$/, ""));
        }
      }
    }
  };

  const handleToUnitChange = (unit: string) => {
    setToUnit(unit);
    // Recalculate if there's a value
    if (fromValue && fromUnitData && toUnitData) {
      const numValue = parseFloat(fromValue);
      if (!isNaN(numValue)) {
        const newToUnitData = currentCategory?.units.find(
          (u) => u.name === unit
        );
        if (newToUnitData) {
          const converted = convertValue(numValue, fromUnitData, newToUnitData);
          setToValue(converted.toFixed(6).replace(/\.?0+$/, ""));
        }
      }
    }
  };

  return (
    <ToolShell
      slug="unit-converter"
      title={tc("tools.unit-converter.name")}
      sub={tc("tools.unit-converter.description")}
    >
      <div className="space-y-6">
        {/* Category picker — a trivial mode switch (panel structure is identical
            per category, only the unit data differs), so ModePicker replaces the
            Tabs-as-category-picker. */}
        <ModePicker
          aria-label={tc("tools.unit-converter.name")}
          value={activeCategory}
          onChange={handleCategoryChange}
          options={conversionCategories.map((category) => ({
            value: category.name,
            label: tAny(`categories.${category.name}`),
          }))}
        />

        <TwoPane
          start={
            <SettingsCard
              title={
                <span className="inline-flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  {tAny(`categories.${activeCategory}`)} {t("converter")}
                </span>
              }
              description={`${t("convertBetween")} ${String(
                tAny(`categories.${activeCategory}`)
              ).toLowerCase()} ${t("units")}`}
            >
              <OptionRow label={t("from")} htmlFor="from-unit">
                <Select value={fromUnit} onValueChange={handleFromUnitChange}>
                  <SelectTrigger id="from-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currentCategory?.units.map((unit) => (
                      <SelectItem key={unit.name} value={unit.name}>
                        {uName(unit.name)} ({sym(unit)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OptionRow>

              <OptionRow label={t("value")} htmlFor="from-value">
                <Input
                  id="from-value"
                  type="number"
                  placeholder={t("enterValue")}
                  value={fromValue}
                  onChange={(e) => handleFromValueChange(e.target.value)}
                  dir="ltr"
                />
              </OptionRow>

              {/* Swap Button */}
              <div className="flex items-center justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSwapUnits}
                  className="rounded-full p-2"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </Button>
              </div>

              <OptionRow label={t("to")} htmlFor="to-unit">
                <Select value={toUnit} onValueChange={handleToUnitChange}>
                  <SelectTrigger id="to-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currentCategory?.units.map((unit) => (
                      <SelectItem key={unit.name} value={unit.name}>
                        {uName(unit.name)} ({sym(unit)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OptionRow>

              <OptionRow label={t("convertedValue")} htmlFor="to-value">
                <Input
                  id="to-value"
                  type="number"
                  placeholder={t("convertedValue")}
                  value={toValue}
                  onChange={(e) => handleToValueChange(e.target.value)}
                  readOnly
                  className="bg-muted"
                  dir="ltr"
                />
              </OptionRow>
            </SettingsCard>
          }
          end={
            <SettingsCard title={t("result")}>
              {fromValue && toValue && fromUnitData && toUnitData ? (
                <div dir="ltr">
                  <p className="text-lg font-medium">
                    <NumberFlow value={parseFloat(fromValue)} />{" "}
                    {sym(fromUnitData)} ={" "}
                    <NumberFlow value={parseFloat(toValue)} />{" "}
                    {sym(toUnitData)}
                  </p>

                  {/* Working Calculation */}
                  <div className="mt-3 p-3 bg-background rounded border">
                    <p className="text-sm font-medium text-muted-foreground mb-2">
                      {t("working")}
                    </p>
                    {activeCategory === "Temperature" ? (
                      <div className="text-sm space-y-1">
                        <p>
                          •{" "}
                          {t("tempToCelsius", {
                            value: fromValue,
                            unit: sym(fromUnitData),
                            celsius: uName("Celsius"),
                          })}
                        </p>
                        <p>
                          •{" "}
                          {t("tempFromCelsius", {
                            celsius: uName("Celsius"),
                            unit: uName(toUnitData.name),
                          })}
                        </p>
                      </div>
                    ) : (
                      <div className="text-sm space-y-1">
                        <p>
                          • {fromValue} {sym(fromUnitData)} ×{" "}
                          {fromUnitData.factor} ={" "}
                          {parseFloat(fromValue) * fromUnitData.factor}{" "}
                          ({t("baseUnit")})
                        </p>
                        <p>
                          • {parseFloat(fromValue) * fromUnitData.factor}{" "}
                          ÷ {toUnitData.factor} = {toValue}{" "}
                          {sym(toUnitData)}
                        </p>
                      </div>
                    )}
                  </div>

                  {activeCategory !== "Temperature" && (
                    <p className="text-xs text-muted-foreground mt-2">
                      1 {sym(fromUnitData)} ={" "}
                      {parseFloat(
                        (fromUnitData.factor / toUnitData.factor).toFixed(6)
                      )}{" "}
                      {sym(toUnitData)}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center text-muted-foreground">
                  {t("enterValuePrompt")}
                </div>
              )}
            </SettingsCard>
          }
        />

        {/* Quick Conversions */}
        <SettingsCard
          title={t("quickConversions")}
          description={t("commonExamples")}
        >
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm"
            dir="ltr"
          >
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{tAny("categories.Length")}</p>
              <p>1 {symOf("Meter")} = 3.281 {symOf("Foot")}</p>
              <p>1 {symOf("Kilometer")} = 0.621 {symOf("Mile")}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{tAny("categories.Weight")}</p>
              <p>1 {symOf("Kilogram")} = 2.205 {symOf("Pound")}</p>
              <p>1 {symOf("Pound")} = 0.454 {symOf("Kilogram")}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{tAny("categories.Temperature")}</p>
              <p>0°C = 32°F</p>
              <p>100°C = 212°F</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{tAny("categories.Area")}</p>
              <p>1 {symOf("Square Meter")} = 10.764 {symOf("Square Foot")}</p>
              <p>1 {symOf("Acre")} = 4,047 {symOf("Square Meter")}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{tAny("categories.Volume")}</p>
              <p>1 {symOf("Liter")} = 0.264 {symOf("Gallon (US)")}</p>
              <p>1 {symOf("Gallon (US)")} = 3.785 {symOf("Liter")}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{tAny("categories.Speed")}</p>
              <p>1 {symOf("Meter per Second")} = 3.6 {symOf("Kilometer per Hour")}</p>
              <p>1 {symOf("Mile per Hour")} = 1.609 {symOf("Kilometer per Hour")}</p>
            </div>
          </div>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
