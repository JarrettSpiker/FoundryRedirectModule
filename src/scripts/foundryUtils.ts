import * as uuid from "uuid";
import { debugLog } from "./logging";

const FOUNDRY_ID_FLAG = "foundry_redirect_id";
let pendingId: Promise<string> | undefined;

export function getUser(): StoredDocument<User> | null {
    return (<Game>game).user;
}

export function isGm(): boolean {
    return !!getUser()?.isGM;
}

// Preserve the existing core flag so upgrading does not change existing links.
// Share in-flight creation to avoid generating multiple IDs on first startup.
export async function getOrCreateFoundryId(): Promise<string> {
    const user = getUser();
    if (!user) throw new Error("No Foundry user is logged in");
    const existing = user.getFlag("core", FOUNDRY_ID_FLAG);
    if (existing) return String(existing);
    if (!pendingId) {
        const id = uuid.v1();
        pendingId = user.setFlag("core", FOUNDRY_ID_FLAG, id).then(() => {
            debugLog("Foundry Redirect ID saved");
            return id;
        }).catch(error => { pendingId = undefined; throw error; });
    }
    return pendingId;
}
