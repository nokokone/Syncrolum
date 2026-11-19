/**
 * Syncrolum Workflow DAG Engine Types
 *
 * Models a Directed Acyclic Graph (DAG) for multi-step, condition-based,
 * and time-delayed automations (similar to GoHighLevel Workflows).
 */

export type WorkflowTriggerType =
  | 'CONTACT_CREATED'
  | 'DEAL_WON'
  | 'DEAL_STAGE_CHANGED'
  | 'FORM_SUBMITTED'
  | 'TASK_OVERDUE'
  | 'APPOINTMENT_BOOKED'
  | 'LINK_CLICKED'
  | 'INBOUND_SMS'
  | 'ORDER_COMPLETED';

export type WorkflowActionType =
  | 'SEND_SMS'
  | 'SEND_EMAIL'
  | 'ADD_TAG'
  | 'REMOVE_TAG'
  | 'SET_CONTACT_STAGE'
  | 'CREATE_TASK'
  | 'ADD_NOTE'
  | 'WEBHOOK';

export type WaitUnit = 'MINUTES' | 'HOURS' | 'DAYS';

export interface WaitConfig {
  mode?: 'DELAY' | 'UNTIL_TIME';
  amount?: number;
  unit?: WaitUnit;
  timeOfDay?: string; // 'HH:mm' e.g. '09:00'
  daysOfWeek?: number[]; // [1, 2, 3, 4, 5] (Monday to Friday)
}

export type ConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'CONTAINS'
  | 'NOT_CONTAINS'
  | 'IS_EMPTY'
  | 'IS_NOT_EMPTY'
  | 'GREATER_THAN'
  | 'LESS_THAN';

export interface ConditionRule {
  field: string; // e.g. 'contact.stage', 'contact.tags', 'contact.email', 'deal.valueCents'
  operator: ConditionOperator;
  value?: unknown;
}

export interface ConditionConfig {
  logicalOperator?: 'AND' | 'OR';
  rules: ConditionRule[];
}

export interface ActionConfigPayload {
  // SEND_SMS
  to?: string;
  smsBody?: string;
  // SEND_EMAIL
  emailSubject?: string;
  emailHtml?: string;
  emailText?: string;
  // ADD_TAG / REMOVE_TAG
  tag?: string;
  // SET_CONTACT_STAGE
  stage?: 'LEAD' | 'PROSPECT' | 'CUSTOMER' | 'CHURNED';
  // CREATE_TASK
  taskTitle?: string;
  dueInHours?: number;
  taskPriority?: 'LOW' | 'NORMAL' | 'HIGH';
  // ADD_NOTE
  noteText?: string;
  // WEBHOOK
  webhookUrl?: string;
  webhookMethod?: 'POST' | 'GET';
  webhookHeaders?: Record<string, string>;
  webhookPayload?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface BaseNode {
  id: string;
  name?: string;
  position?: { x: number; y: number };
  config?: Record<string, unknown>;
}

export interface TriggerNode extends BaseNode {
  type: 'TRIGGER';
  triggerType: WorkflowTriggerType;
  triggerConfig?: Record<string, unknown>;
}

export interface ActionNode extends BaseNode {
  type: 'ACTION';
  actionType: WorkflowActionType;
  actionConfig?: ActionConfigPayload;
}

export interface WaitNode extends BaseNode {
  type: 'WAIT';
  waitConfig?: WaitConfig;
}

export interface ConditionNode extends BaseNode {
  type: 'CONDITION';
  conditionConfig?: ConditionConfig;
}

export type WorkflowNode = TriggerNode | ActionNode | WaitNode | ConditionNode;

export interface WorkflowEdge {
  id?: string;
  source: string; // source node id
  target: string; // target node id
  sourceHandle?: 'DEFAULT' | 'TRUE' | 'FALSE' | string;
}

export interface WorkflowGraph {
  id?: string;
  name?: string;
  version?: 1 | number;
  trigger?: {
    type: WorkflowTriggerType;
    filters?: Record<string, unknown>;
    config?: Record<string, unknown>;
  };
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface StepExecutionResult {
  stepId: string;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED' | 'WAITING';
  executedAt: string;
  error?: string;
  branchTaken?: 'TRUE' | 'FALSE' | 'DEFAULT' | string;
  output?: Record<string, unknown>;
}

export interface WorkflowExecutionContext {
  contactId?: string | undefined;
  dealId?: string | undefined;
  orderId?: string | undefined;
  taskId?: string | undefined;
  formId?: string | undefined;
  submissionId?: string | undefined;
  stageId?: string | undefined;
  stageName?: string | undefined;
  appointmentId?: string | undefined;
  triggerLinkId?: string | undefined;
  // State machine accumulator
  currentStepId?: string | null;
  stepResults?: Record<string, StepExecutionResult>;
  waitingUntil?: string | null;
  [key: string]: unknown;
}

