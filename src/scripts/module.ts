import { displayCustomizationDialogue } from "./customization";
import { getOrCreateFoundryId, isGm } from "./foundryUtils";
import { debugLog, displayErrorMessageToUser } from "./logging";
import { getRedirectAddress, postFoundryInfo } from "./server";

declare const foundry: any;

async function refreshIpData(): Promise<void> {
    try {
        // This is the same address data used by v13's InvitationLinks._prepareContext.
        const addresses = (game as any).data.addresses;
        if (!addresses?.local || !addresses?.remote) {
            displayErrorMessageToUser("Could not determine Foundry's local and external addresses.");
            return;
        }
        await postFoundryInfo(await getOrCreateFoundryId(), addresses.remote, addresses.local);
    } catch (error) {
        console.error("Foundry Redirect: Could not refresh addresses", error);
    } finally {
        // Retry even if Foundry or the redirect service is temporarily unavailable.
        setTimeout(refreshIpData, 60 * 60 * 1000);
    }
}

Hooks.on("ready", async () => {
    if (isGm()) await refreshIpData();
});

// In v13 the render hook receives an HTMLElement, not a jQuery object.
Hooks.on("renderInvitationLinks", async (links: any, html: HTMLElement) => {
    const address = await getRedirectAddress();
    if (!address || !html.isConnected) return;
    const content = html.querySelector<HTMLElement>(".window-content") || html;
    content.querySelector("#foundry-redirect-data")?.remove();
    const section = document.createElement("div");
    section.id = "foundry-redirect-data";
    section.innerHTML = await foundry.applications.handlebars.renderTemplate(
        "modules/foundry-redirect/templates/invitationInsertion.html", {...address, isGm: isGm()}
    );
    if (!html.isConnected) return;
    content.prepend(section);
    section.querySelectorAll<HTMLInputElement>("input.invite-link").forEach(input => {
        input.addEventListener("click", () => {
            input.select();
            (game as any).clipboard.copyPlainText(input.value);
            ui.notifications?.info("INVITATIONS.Copied", {localize: true} as any);
        });
    });
    section.querySelector<HTMLAnchorElement>("#customize-redirect-link")?.addEventListener("click", event => {
        event.preventDefault();
        displayCustomizationDialogue(() => links.render());
    });
    debugLog("Foundry Redirect: Added invitation links");
});
