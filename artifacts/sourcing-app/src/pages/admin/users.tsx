import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  useListUsers,
  useUpdateUserRole,
  getListUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Loader2, ShieldCheck, User, Users, KeyRound, Copy, Check } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

type AdminUser = {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: string;
  createdAt: string;
  orderCount: number;
};

type RoleChangeIntent = { user: AdminUser; newRole: string } | null;
type ResetResult = { email: string | null; tempPassword: string } | null;

export default function AdminUsers() {
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<RoleChangeIntent>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [resetting, setResetting] = useState<string | null>(null); // user id being password-reset
  const [resetResult, setResetResult] = useState<ResetResult>(null);
  const [copied, setCopied] = useState(false);

  const { data: users = [], isLoading } = useListUsers({
    query: { queryKey: getListUsersQueryKey() },
  });

  const updateRole = useUpdateUserRole();

  const handleRoleSelect = (targetUser: AdminUser, newRole: string) => {
    if (newRole === targetUser.role) return;
    setPending({ user: targetUser, newRole });
  };

  const confirmRoleChange = async () => {
    if (!pending) return;
    setSaving(pending.user.id);
    setPending(null);
    try {
      await updateRole.mutateAsync({
        id: pending.user.id,
        data: { role: pending.newRole as "admin" | "customer" },
      });
      toast.success(
        `${displayName(pending.user)} is now ${pending.newRole === "admin" ? "an Admin" : "a Customer"}.`
      );
      queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update role.");
    } finally {
      setSaving(null);
    }
  };

  const handleResetPassword = async (targetUser: AdminUser) => {
    setResetting(targetUser.id);
    try {
      const session = await import("@/lib/supabase").then(m => m.supabase.auth.getSession());
      const token = session.data.session?.access_token ?? "";
      const resp = await fetch(`/api/admin/users/${targetUser.id}/reset-password`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error ?? "Failed to reset password.");
      }
      const { tempPassword, email } = await resp.json() as { tempPassword: string; email: string };
      setResetResult({ tempPassword, email });
    } catch (err: any) {
      toast.error(err?.message || "Failed to reset password.");
    } finally {
      setResetting(null);
    }
  };

  const copyPassword = async () => {
    if (!resetResult) return;
    await navigator.clipboard.writeText(resetResult.tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!me || me.role !== "admin") return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
        <p className="text-muted-foreground mt-1">
          Promote customers to admin or revoke admin access. You cannot change your own role.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Users className="h-5 w-5 text-primary" />}
          label="Total Users"
          value={isLoading ? "—" : String(users.length)}
        />
        <StatCard
          icon={<ShieldCheck className="h-5 w-5 text-amber-600" />}
          label="Admins"
          value={isLoading ? "—" : String(users.filter((u: AdminUser) => u.role === "admin").length)}
        />
        <StatCard
          icon={<User className="h-5 w-5 text-sky-600" />}
          label="Customers"
          value={isLoading ? "—" : String(users.filter((u: AdminUser) => u.role === "customer").length)}
        />
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="border-b pb-4">
          <CardTitle className="text-base">All Accounts</CardTitle>
          <CardDescription>
            Role changes take effect immediately. Users must re-login to see updated access.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="pl-6">Name / Email</TableHead>
                  <TableHead className="text-center">Orders</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right pr-6">Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                      No users yet.
                    </TableCell>
                  </TableRow>
                )}
                {users.map((u: AdminUser) => {
                  const isSelf = u.id === me?.id;
                  const isSaving = saving === u.id;
                  return (
                    <TableRow key={u.id} className="group">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-primary">
                              {(displayName(u) || u.email || "?")[0].toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-sm leading-tight">
                              {displayName(u) || <span className="text-muted-foreground italic">No name</span>}
                              {isSelf && (
                                <span className="ml-2 text-[10px] font-semibold bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase tracking-wider">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">{u.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-sm font-medium">{u.orderCount}</span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(u.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        {isSelf ? (
                          // Can't change own role — show read-only badge
                          <div className="flex justify-end">
                            <RoleBadge role={u.role} />
                          </div>
                        ) : isSaving ? (
                          <div className="flex justify-end">
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          </div>
                        ) : (
                          <div className="flex justify-end items-center gap-2">
                            {u.role === "customer" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 text-xs text-amber-700 border-amber-300 hover:bg-amber-50 dark:text-amber-400 dark:border-amber-700 dark:hover:bg-amber-950/30"
                                disabled={resetting === u.id}
                                onClick={() => handleResetPassword(u)}
                                title="Generate a temporary password to share with the customer"
                              >
                                {resetting === u.id
                                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  : <KeyRound className="h-3.5 w-3.5" />
                                }
                                Reset Password
                              </Button>
                            )}
                            <Select
                              value={u.role}
                              onValueChange={(val) => handleRoleSelect(u, val)}
                            >
                              <SelectTrigger className="w-[160px] h-8 text-sm">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent align="end">
                                <SelectItem value="customer">
                                  <div className="flex items-center gap-2">
                                    <User className="h-3.5 w-3.5 text-sky-600" />
                                    Customer
                                  </div>
                                </SelectItem>
                                <SelectItem value="international_sourcing_partner">
                                  <div className="flex items-center gap-2">
                                    <Users className="h-3.5 w-3.5 text-violet-600" />
                                    Sourcing Partner
                                  </div>
                                </SelectItem>
                                <SelectItem value="admin">
                                  <div className="flex items-center gap-2">
                                    <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                                    Admin
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Reset password result dialog */}
      <Dialog open={!!resetResult} onOpenChange={(open) => { if (!open) { setResetResult(null); setCopied(false); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-600" />
              Temporary Password Generated
            </DialogTitle>
            <DialogDescription>
              Share this temporary password with <strong>{resetResult?.email}</strong> via WhatsApp or phone. They should change it after logging in.
              <br /><br />
              <span className="text-xs text-muted-foreground">Fur-sirta ku dir WhatsApp. Ka dib galitaanka, waa in ay bedelaan.</span>
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 mt-2">
            <Input
              readOnly
              value={resetResult?.tempPassword ?? ""}
              className="font-mono text-base tracking-wider"
            />
            <Button
              variant="outline"
              size="icon"
              className="shrink-0"
              onClick={copyPassword}
              title="Copy to clipboard"
            >
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {copied ? "✓ Copied!" : "Click the copy button to copy to clipboard."}
          </p>
        </DialogContent>
      </Dialog>

      {/* Confirmation dialog */}
      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm role change</AlertDialogTitle>
            <AlertDialogDescription>
              {pending && (
                <>
                  Change{" "}
                  <strong>{displayName(pending.user) || pending.user.email}</strong> from{" "}
                  <strong>{pending.user.role}</strong> to{" "}
                  <strong>{pending.newRole}</strong>?
                  {pending.newRole === "admin" && (
                    <span className="block mt-2 text-amber-700 dark:text-amber-400">
                      This gives full access to all orders and admin tools.
                    </span>
                  )}
                  {pending.newRole === "customer" && (
                    <span className="block mt-2">
                      This removes all admin access immediately.
                    </span>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRoleChange}
              className={pending?.newRole === "admin" ? "bg-amber-600 hover:bg-amber-700" : ""}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function displayName(u: AdminUser) {
  return [u.firstName, u.lastName].filter(Boolean).join(" ");
}

function RoleBadge({ role }: { role: string }) {
  if (role === "admin") return (
    <Badge variant="outline" className="border-amber-500 text-amber-700 gap-1">
      <ShieldCheck className="h-3 w-3" /> Admin
    </Badge>
  );
  if (role === "international_sourcing_partner") return (
    <Badge variant="outline" className="border-violet-400 text-violet-700 gap-1">
      <Users className="h-3 w-3" /> Sourcing Partner
    </Badge>
  );
  return (
    <Badge variant="outline" className="border-sky-400 text-sky-700 gap-1">
      <User className="h-3 w-3" /> Customer
    </Badge>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-muted">{icon}</div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </div>
    </Card>
  );
}
