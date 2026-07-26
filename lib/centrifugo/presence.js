const asRecord = (value) => typeof value === "object" && value !== null
    ? value
    : null;
const getPresenceClients = (presence) => presence.clients ?? presence.presence ?? {};
const getConnectionIdFromInfo = (info) => {
    const record = asRecord(info);
    const connectionId = record?.connectionId;
    return typeof connectionId === "string" ? connectionId : null;
};
export const getConnectionIdFromPresenceClient = (clientInfo) => {
    const client = asRecord(clientInfo);
    if (!client)
        return null;
    return (getConnectionIdFromInfo(client.connInfo) ??
        getConnectionIdFromInfo(client.info));
};
export const presenceHasConnectionId = (presence, connectionId) => Object.values(getPresenceClients(presence)).some((clientInfo) => getConnectionIdFromPresenceClient(clientInfo) === connectionId);
