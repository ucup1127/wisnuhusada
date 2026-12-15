"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";

export type SelectOptionItem = {
    value: string;
    label: string;
};

type SearchableSelectProps = {
    value: string;
    placeholder: string;
    options: SelectOptionItem[];
    isNight: boolean;
    disabled?: boolean;
    onChange: (value: string) => void;
};

type DropdownCoords = {
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
};

export default function SearchableSelect({
    value,
    placeholder,
    options,
    isNight,
    disabled = false,
    onChange,
}: SearchableSelectProps) {
    const [open, setOpen] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [coords, setCoords] = useState<DropdownCoords | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const updatePosition = useCallback(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const estimatedHeight = 260;
        const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;
        setCoords({
            top: openUpward ? rect.top - 4 : rect.bottom + 4,
            left: rect.left,
            width: rect.width,
            openUpward,
        });
    }, []);

    useEffect(() => {
        if (!open) return;

        const handleOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            const inTrigger = containerRef.current?.contains(target);
            const inDropdown = dropdownRef.current?.contains(target);
            if (!inTrigger && !inDropdown) {
                setOpen(false);
            }
        };

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };

        const handleReposition = () => updatePosition();

        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleEscape);
        window.addEventListener("resize", handleReposition);
        window.addEventListener("scroll", handleReposition, true);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleEscape);
            window.removeEventListener("resize", handleReposition);
            window.removeEventListener("scroll", handleReposition, true);
        };
    }, [open, updatePosition]);

    const filteredOptions = useMemo(() => {
        const validOptions = options.filter((o) => o.value !== "");
        const q = searchText.trim().toLowerCase();
        if (!q) return validOptions;
        return validOptions.filter((o) => o.label.toLowerCase().includes(q));
    }, [options, searchText]);

    const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const toggleDropdown = () => {
        if (disabled) return;
        const next = !open;
        if (next) {
            updatePosition();
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 0);
        } else {
            setOpen(false);
        }
    };

    return (
        <div className="relative" ref={containerRef}>
            <div
                onClick={toggleDropdown}
                role="combobox"
                aria-expanded={open}
                aria-disabled={disabled}
                aria-controls="searchable-select-list"
                tabIndex={disabled ? -1 : 0}
                onKeyDown={(e) => {
                    if (disabled) return;
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleDropdown();
                    }
                }}
                className={`w-full rounded border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                    disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                } ${boxClass}`}
            >
                <span className={`truncate ${value ? "font-medium" : "opacity-75"}`}>
                    {selectedLabel}
                </span>
                <ChevronDown
                    className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </div>

            {open &&
                coords &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        id="searchable-select-list"
                        role="listbox"
                        style={{
                            position: "fixed",
                            left: coords.left,
                            width: coords.width,
                            top: coords.openUpward ? undefined : coords.top,
                            bottom: coords.openUpward
                                ? window.innerHeight - coords.top
                                : undefined,
                        }}
                        className={`rounded border shadow-2xl z-[9999] overflow-hidden ${boxClass}`}
                    >
                        <div
                            className={`p-1.5 border-b flex items-center gap-2 ${
                                isNight ? "border-stone-700" : "border-stone-200"
                            }`}
                        >
                            <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <input
                                ref={inputRef}
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                className="w-full bg-transparent text-xs focus:outline-none py-0.5"
                                placeholder="Cari..."
                            />
                        </div>

                        <div className="max-h-56 overflow-y-auto divide-y divide-stone-500/10">
                            <button
                                type="button"
                                onClick={() => {
                                    onChange("");
                                    setOpen(false);
                                    setSearchText("");
                                }}
                                className={`w-full px-3 py-2 text-left text-xs cursor-pointer ${
                                    !value
                                        ? "bg-[#2b7bba] text-white font-semibold"
                                        : isNight
                                          ? "bg-stone-900/70 text-stone-300 hover:bg-white/10"
                                          : "bg-stone-200/70 text-stone-700 hover:bg-stone-200"
                                }`}
                            >
                                {placeholder}
                            </button>

                            {filteredOptions.length === 0 ? (
                                <div className="px-3 py-2 text-xs opacity-65">
                                    Tidak ditemukan
                                </div>
                            ) : (
                                filteredOptions.map((opt, idx) => (
                                    <button
                                        key={`${opt.value}-${idx}`}
                                        type="button"
                                        onClick={() => {
                                            onChange(opt.value);
                                            setOpen(false);
                                            setSearchText("");
                                        }}
                                        className={`w-full px-3 py-2 text-left text-xs cursor-pointer ${
                                            opt.value === value
                                                ? "bg-[#2b7bba] text-white font-semibold"
                                                : isNight
                                                  ? "hover:bg-white/10"
                                                  : "hover:bg-sky-50"
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
