/**
 * Application progress tracker — shows the stage of a pending agent application.
 * Stages: submitted → under_review → identity_verification → interview → approved → active
 */
import { motion } from 'framer-motion';
import { Check, Clock, Shield, MessageSquare, UserCheck, Zap } from 'lucide-react';

export type ApplicationStage =
  | 'submitted'
  | 'under_review'
  | 'identity_verification'
  | 'interview'
  | 'approved'
  | 'active';

const STAGES: Array<{
  key: ApplicationStage;
  icon: React.ElementType;
  labelSo: string;
  labelEn: string;
  optional?: boolean;
}> = [
  { key: 'submitted', icon: Clock, labelSo: 'La Gudbiyay', labelEn: 'Submitted' },
  { key: 'under_review', icon: Shield, labelSo: 'La Eegayaa', labelEn: 'Under Review' },
  { key: 'identity_verification', icon: UserCheck, labelSo: 'Xaqiijinta Aqoonsiga', labelEn: 'Identity Verification' },
  { key: 'interview', icon: MessageSquare, labelSo: 'Wareysiga', labelEn: 'Interview', optional: true },
  { key: 'approved', icon: Check, labelSo: 'La Ansixiyay', labelEn: 'Approved' },
  { key: 'active', icon: Zap, labelSo: 'Firfircoon', labelEn: 'Active' },
];

const STAGE_ORDER = STAGES.map(s => s.key);

function getStageIndex(stage: string): number {
  const idx = STAGE_ORDER.indexOf(stage as ApplicationStage);
  return idx >= 0 ? idx : 0;
}

interface ApplicationProgressProps {
  stage: string;
  status: string; // pending | approved | rejected | more_info_required
}

export function ApplicationProgress({ stage, status }: ApplicationProgressProps) {
  const currentIdx = getStageIndex(stage);
  const isRejected = status === 'rejected';

  return (
    <div className="w-full">
      {/* Mobile: vertical layout */}
      <div className="flex flex-col gap-0 sm:hidden">
        {STAGES.map((s, i) => {
          const isDone = !isRejected && i < currentIdx;
          const isCurrent = !isRejected && i === currentIdx;
          const Icon = s.icon;

          return (
            <div key={s.key} className="flex items-start gap-3">
              {/* Line + circle column */}
              <div className="flex flex-col items-center">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: i * 0.08 }}
                  className={`h-8 w-8 rounded-full flex items-center justify-center border-2 shrink-0 z-10 ${
                    isDone
                      ? 'bg-primary border-primary text-white'
                      : isCurrent
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-muted border-border text-muted-foreground/40'
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
                </motion.div>
                {i < STAGES.length - 1 && (
                  <div
                    className={`w-0.5 h-6 ${i < currentIdx ? 'bg-primary' : 'bg-border'}`}
                  />
                )}
              </div>
              {/* Label */}
              <div className="pt-1 pb-3">
                <p className={`text-sm font-semibold leading-tight ${isCurrent ? 'text-primary' : isDone ? 'text-foreground' : 'text-muted-foreground/50'}`}>
                  {s.labelSo}
                  {s.optional && (
                    <span className="ml-1 text-[10px] text-muted-foreground font-normal">(optional)</span>
                  )}
                </p>
                <p className={`text-xs leading-tight ${isCurrent ? 'text-primary/70' : isDone ? 'text-muted-foreground' : 'text-muted-foreground/40'}`}>
                  {s.labelEn}
                </p>
                {isCurrent && (
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-block mt-1 text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium"
                  >
                    Marxaladda hadda — Current stage
                  </motion.span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: horizontal layout */}
      <div className="hidden sm:flex items-start gap-0 w-full overflow-x-auto pb-2">
        {STAGES.map((s, i) => {
          const isDone = !isRejected && i < currentIdx;
          const isCurrent = !isRejected && i === currentIdx;
          const Icon = s.icon;
          const isLast = i === STAGES.length - 1;

          return (
            <div key={s.key} className="flex items-start flex-1 min-w-0">
              <div className="flex flex-col items-center flex-1 min-w-0">
                {/* Circle + connector line */}
                <div className="flex items-center w-full">
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.07, type: 'spring', stiffness: 200 }}
                    className={`h-9 w-9 rounded-full flex items-center justify-center border-2 shrink-0 ${
                      isDone
                        ? 'bg-primary border-primary text-white shadow-sm'
                        : isCurrent
                        ? 'bg-primary/10 border-primary text-primary shadow-md ring-4 ring-primary/20'
                        : 'bg-muted border-border text-muted-foreground/40'
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
                  </motion.div>
                  {!isLast && (
                    <div className="flex-1 h-0.5 mx-1">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: isDone ? 1 : 0 }}
                        transition={{ delay: i * 0.07 + 0.1, duration: 0.3 }}
                        className="h-full bg-primary origin-left"
                        style={{ transformOrigin: 'left' }}
                      />
                      <div
                        className={`h-full bg-border -mt-0.5 ${isDone ? 'opacity-0' : 'opacity-100'}`}
                      />
                    </div>
                  )}
                </div>
                {/* Label */}
                <div className="mt-2 text-center px-1 min-w-0">
                  <p className={`text-[11px] font-semibold leading-tight truncate ${
                    isCurrent ? 'text-primary' : isDone ? 'text-foreground' : 'text-muted-foreground/50'
                  }`}>
                    {s.labelSo}
                    {s.optional && <span className="text-[9px] font-normal block">optional</span>}
                  </p>
                  <p className={`text-[10px] leading-tight truncate ${
                    isCurrent ? 'text-primary/70' : isDone ? 'text-muted-foreground' : 'text-muted-foreground/40'
                  }`}>
                    {s.labelEn}
                  </p>
                  {isCurrent && (
                    <motion.div
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="mt-1 h-1.5 w-1.5 rounded-full bg-primary mx-auto animate-pulse"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rejected state */}
      {isRejected && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-sm text-destructive"
        >
          <p className="font-semibold">Codsigaagu waa la diiday — Application not approved</p>
          <p className="text-xs mt-0.5 text-destructive/80">
            You may apply again after 30 days or contact support for more information.
          </p>
        </motion.div>
      )}
    </div>
  );
}
