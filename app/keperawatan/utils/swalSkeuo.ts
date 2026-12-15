import Swal, { type SweetAlertOptions, type SweetAlertResult } from "sweetalert2";

export type SkeuoSwalTone = "primary" | "danger" | "amber";

export type SkeuoSwalOptions = SweetAlertOptions & {
    tone?: SkeuoSwalTone;
};

export function fireSkeuoSwal(
    isNight: boolean,
    options: SkeuoSwalOptions
): Promise<SweetAlertResult> {
    const {
        tone,
        customClass,
        confirmButtonColor,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        cancelButtonColor: _ignoredCancelColor,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        background: _ignoredBg,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        color: _ignoredColor,
        ...rest
    } = options;

    let resolvedTone: SkeuoSwalTone = tone || "primary";
    if (!tone) {
        if (confirmButtonColor === "#dc2626" || rest.icon === "error") {
            resolvedTone = "danger";
        } else if (confirmButtonColor === "#d97706" || rest.icon === "warning") {
            resolvedTone = "amber";
        }
    }

    const popupAccentClass =
        resolvedTone === "danger"
            ? "skeuo-swal-danger"
            : resolvedTone === "amber"
              ? "skeuo-swal-warning"
              : "";

    const confirmBtnClass =
        resolvedTone === "danger"
            ? "skeuo-swal-btn skeuo-swal-confirm-danger"
            : resolvedTone === "amber"
              ? "skeuo-swal-btn skeuo-swal-confirm-amber"
              : "skeuo-swal-btn skeuo-swal-confirm-primary";

    const cancelBtnClass = isNight
        ? "skeuo-swal-btn skeuo-swal-cancel-dark"
        : "skeuo-swal-btn skeuo-swal-cancel-light";

    return Swal.fire({
        ...rest,
        buttonsStyling: false,
        timerProgressBar: rest.timer ? (rest.timerProgressBar ?? true) : rest.timerProgressBar,
        customClass: {
            container: "skeuo-swal-container",
            popup: `skeuo-swal-popup ${isNight ? "skeuo-swal-dark" : "skeuo-swal-light"} ${popupAccentClass}`.trim(),
            title: "skeuo-swal-title",
            htmlContainer: "skeuo-swal-html",
            actions: "skeuo-swal-actions",
            confirmButton: confirmBtnClass,
            cancelButton: cancelBtnClass,
            timerProgressBar: "skeuo-swal-timer-bar",
            ...(typeof customClass === "object" && customClass !== null ? customClass : {}),
        },
    });
}
