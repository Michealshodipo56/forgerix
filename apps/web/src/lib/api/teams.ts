import { apiCall } from "./client";

export interface TeamView {
  id: string;
  name: string;
  ownerId: string;
}

export interface TeamMemberView {
  id: string;
  userId: string | null;
  name: string | null;
  email: string | null;
  role: "owner" | "editor" | "viewer";
  status: "invited" | "active";
  invitedAt: string | null;
  joinedAt: string | null;
  isYou: boolean;
}

export interface InvitePreview {
  teamName: string;
  role: string;
  alreadyUsed: boolean;
}

export const teamsApi = {
  async getMyTeam(): Promise<{ team: TeamView; members: TeamMemberView[] }> {
    const res = await apiCall<{ success: boolean; data: { team: TeamView; members: TeamMemberView[] } }>(
      "/teams/me",
    );
    return res.data;
  },

  async createInvite(opts: { email?: string; role?: "editor" | "viewer" }): Promise<{
    inviteId: string;
    teamName: string;
  }> {
    const res = await apiCall<{ success: boolean; data: { inviteId: string; teamName: string } }>(
      "/teams/invite",
      { method: "POST", body: JSON.stringify(opts) },
    );
    return res.data;
  },

  async getInvitePreview(inviteId: string): Promise<InvitePreview> {
    const res = await apiCall<{ success: boolean; data: InvitePreview }>(
      `/teams/invite/${inviteId}`,
    );
    return res.data;
  },

  async acceptInvite(inviteId: string): Promise<{ teamName: string }> {
    const res = await apiCall<{ success: boolean; data: { teamName: string } }>(
      `/teams/invite/${inviteId}/accept`,
      { method: "POST" },
    );
    return res.data;
  },

  async updateMemberRole(memberId: string, role: "editor" | "viewer"): Promise<TeamMemberView> {
    const res = await apiCall<{ success: boolean; data: TeamMemberView }>(
      `/teams/members/${memberId}`,
      { method: "PATCH", body: JSON.stringify({ role }) },
    );
    return res.data;
  },

  async removeMember(memberId: string): Promise<void> {
    await apiCall(`/teams/members/${memberId}`, { method: "DELETE" });
  },
};
