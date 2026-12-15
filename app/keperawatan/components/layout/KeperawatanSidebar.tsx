"use client";

import React from "react";
import {
    Hospital,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { KEPERAWATAN_MENUS } from "../../menuConfig";

type KeperawatanSidebarProps = {
    sidebarOpen: boolean;
    onToggleSidebar: () => void;
    activeMenu: string;
    onSelectMenu: (menuId: string) => void;
    expandedMenus: Record<string, boolean>;
    onToggleSubMenu: (menuId: string) => void;
};

export default function KeperawatanSidebar({
    sidebarOpen,
    onToggleSidebar,
    activeMenu,
    onSelectMenu,
    expandedMenus,
    onToggleSubMenu,
}: KeperawatanSidebarProps) {
    return (
        <aside
            className={`skeuo-leather relative h-screen overflow-hidden flex flex-col justify-between border-r-2 border-black/80 shadow-[6px_0_18px_rgba(0,0,0,0.45)] transition-all duration-500 ease-in-out shrink-0 z-20 ${
                sidebarOpen ? "w-68" : "w-20"
            }`}
        >
            {/* Garis jahitan kulit vertikal */}
            <div className="pointer-events-none absolute top-2 bottom-2 right-1.5 w-px border-r border-dashed border-stone-500/40" />

            <div className="flex-1 min-h-0 flex flex-col">
                {/* Header Brand Sidebar */}
                <div
                    className={`h-20 shrink-0 flex items-center border-b border-black/50 transition-all duration-300 ${
                        sidebarOpen ? "px-4 justify-start" : "px-0 pr-1.5 justify-center"
                    }`}
                >
                    <div className="w-11 h-11 rounded-full skeuo-btn-dark flex items-center justify-center shrink-0 border-2 border-[#5bc0eb]/60">
                        <Hospital className="w-5 h-5 text-[#5bc0eb]" />
                    </div>
                    <div
                        className={`overflow-hidden transition-all duration-300 ${
                            sidebarOpen ? "ml-3 opacity-100 max-w-[180px]" : "ml-0 opacity-0 max-w-0"
                        }`}
                    >
                        <h1 className="font-bold text-sm text-stone-100 whitespace-nowrap">
                            RS. Wisnu Husada
                        </h1>
                        <p className="text-[10px] text-[#5bc0eb] uppercase tracking-wider whitespace-nowrap">
                            Unit Keperawatan
                        </p>
                    </div>
                </div>

                {/* Daftar Menu Sidebar */}
                <nav
                    aria-label="Sidebar Menu Keperawatan"
                    className={`flex-1 min-h-0 space-y-2.5 mt-2 overflow-y-auto ${
                        sidebarOpen ? "p-3" : "py-3 pl-2.5 pr-3.5"
                    }`}
                >
                    {KEPERAWATAN_MENUS.map((item) => {
                        const Icon = item.icon;
                        const hasSub = Boolean(item.subItems?.length);
                        const isExpanded = Boolean(expandedMenus[item.id]);
                        const isParentActive =
                            activeMenu === item.id ||
                            Boolean(item.subItems?.some((sub) => sub.id === activeMenu));

                        return (
                            <div key={item.id} className="space-y-1.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        hasSub ? onToggleSubMenu(item.id) : onSelectMenu(item.id)
                                    }
                                    title={!sidebarOpen ? item.label : undefined}
                                    className={`relative w-full flex items-center py-3 rounded-lg transition-all cursor-pointer ${
                                        sidebarOpen
                                            ? "justify-between px-3"
                                            : "justify-center px-0"
                                    } ${
                                        isParentActive && !hasSub
                                            ? "skeuo-screen text-[#5bc0eb]"
                                            : isParentActive && hasSub
                                              ? "skeuo-btn-dark text-[#5bc0eb] border border-[#5bc0eb]/40"
                                              : "skeuo-btn-dark text-stone-300 hover:text-white"
                                    }`}
                                >
                                    <div
                                        className={`flex items-center min-w-0 ${
                                            sidebarOpen ? "" : "justify-center"
                                        }`}
                                    >
                                        <span
                                            className={`rounded-full shrink-0 ${
                                                sidebarOpen
                                                    ? "w-2 h-2 mr-3"
                                                    : "w-1.5 h-1.5 absolute top-1.5 right-1.5"
                                            } ${
                                                isParentActive
                                                    ? "bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]"
                                                    : "bg-stone-600"
                                            }`}
                                        />
                                        <Icon className="w-5 h-5 shrink-0" />
                                        <span
                                            className={`font-medium text-sm whitespace-nowrap overflow-hidden transition-all duration-300 ${
                                                sidebarOpen
                                                    ? "ml-3 opacity-100 max-w-[155px]"
                                                    : "ml-0 opacity-0 max-w-0"
                                            }`}
                                        >
                                            {item.label}
                                        </span>
                                    </div>
                                    {hasSub && sidebarOpen && (
                                        <ChevronDown
                                            className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-300 ${
                                                isExpanded ? "rotate-180 text-[#5bc0eb]" : ""
                                            }`}
                                        />
                                    )}
                                </button>

                                {/* Submenu Accordion */}
                                {hasSub && sidebarOpen && (
                                    <div
                                        className={`grid transition-all duration-300 ${
                                            isExpanded
                                                ? "grid-rows-[1fr] opacity-100"
                                                : "grid-rows-[0fr] opacity-0 pointer-events-none"
                                        }`}
                                    >
                                        <div className="overflow-hidden">
                                            <div className="skeuo-screen rounded-lg p-1.5 ml-3 space-y-1 border-l-2 border-[#5bc0eb]/40">
                                                {item.subItems!.map((sub) => {
                                                    const isSubActive = activeMenu === sub.id;
                                                    return (
                                                        <button
                                                            key={sub.id}
                                                            type="button"
                                                            onClick={() => onSelectMenu(sub.id)}
                                                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium cursor-pointer text-left transition-colors ${
                                                                isSubActive
                                                                    ? "bg-[#5bc0eb]/15 text-[#5bc0eb] font-bold"
                                                                    : "text-stone-400 hover:text-stone-100"
                                                            }`}
                                                        >
                                                            <span
                                                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                                    isSubActive
                                                                        ? "bg-[#5bc0eb]"
                                                                        : "bg-stone-600"
                                                                }`}
                                                            />
                                                            <span className="truncate">{sub.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>
            </div>

            {/* Tombol Tutup / Buka Panel */}
            <div className={`border-t border-black/50 ${sidebarOpen ? "p-3" : "py-3 pl-2.5 pr-3.5"}`}>
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    title={sidebarOpen ? "Tutup Panel" : "Buka Panel"}
                    aria-label={sidebarOpen ? "Tutup Panel" : "Buka Panel"}
                    className="w-full py-2.5 px-3 rounded-lg skeuo-btn-dark flex items-center justify-center gap-2 text-xs font-semibold uppercase text-stone-300 hover:text-[#5bc0eb] cursor-pointer"
                >
                    {sidebarOpen ? (
                        <>
                            <ChevronLeft className="w-4 h-4 text-[#5bc0eb]" />
                            <span>Tutup Panel</span>
                        </>
                    ) : (
                        <ChevronRight className="w-4 h-4 text-[#5bc0eb]" />
                    )}
                </button>
            </div>
        </aside>
    );
}
