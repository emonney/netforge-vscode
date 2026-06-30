// A compact multi-step input helper (QuickPick / InputBox with Back navigation), adapted from the
// official VS Code extension samples (MIT). Lets the New Project wizard feel native — Back arrow,
// step counters, validation — instead of a chain of disconnected prompts.

import { Disposable, QuickInput, QuickInputButton, QuickInputButtons, QuickPickItem, window } from 'vscode';

class InputFlowAction {
  static back = new InputFlowAction();
  static cancel = new InputFlowAction();
  static resume = new InputFlowAction();
}

type InputStep = (input: MultiStepInput) => Thenable<InputStep | void>;

interface QuickPickParameters<T extends QuickPickItem> {
  title: string;
  step: number;
  totalSteps: number;
  items: T[];
  activeItem?: T;
  placeholder: string;
  buttons?: QuickInputButton[];
}

interface InputBoxParameters {
  title: string;
  step: number;
  totalSteps: number;
  value: string;
  prompt: string;
  placeholder?: string;
  password?: boolean;
  validate: (value: string) => Promise<string | undefined>;
  buttons?: QuickInputButton[];
}

export class MultiStepInput {
  static async run(start: InputStep): Promise<void> {
    const input = new MultiStepInput();
    return input.stepThrough(start);
  }

  private current?: QuickInput;
  private steps: InputStep[] = [];

  private async stepThrough(start: InputStep): Promise<void> {
    let step: InputStep | void = start;
    while (step) {
      this.steps.push(step);
      if (this.current) {
        this.current.enabled = false;
        this.current.busy = true;
      }
      try {
        step = await step(this);
      } catch (err) {
        if (err === InputFlowAction.back) {
          this.steps.pop();
          step = this.steps.pop();
        } else if (err === InputFlowAction.resume) {
          step = this.steps.pop();
        } else if (err === InputFlowAction.cancel) {
          step = undefined;
        } else {
          throw err;
        }
      }
    }
    if (this.current) this.current.dispose();
  }

  async showQuickPick<T extends QuickPickItem>(params: QuickPickParameters<T>): Promise<T> {
    const disposables: Disposable[] = [];
    try {
      return await new Promise<T>((resolve, reject) => {
        const input = window.createQuickPick<T>();
        input.title = params.title;
        input.step = params.step;
        input.totalSteps = params.totalSteps;
        input.placeholder = params.placeholder;
        input.items = params.items;
        input.ignoreFocusOut = true;
        if (params.activeItem) input.activeItems = [params.activeItem];
        input.buttons = [...(params.step > 1 ? [QuickInputButtons.Back] : []), ...(params.buttons ?? [])];
        disposables.push(
          input.onDidTriggerButton((b) =>
            b === QuickInputButtons.Back ? reject(InputFlowAction.back) : undefined,
          ),
          input.onDidChangeSelection((items) => items[0] && resolve(items[0])),
          input.onDidHide(() => reject(InputFlowAction.cancel)),
        );
        this.current?.dispose();
        this.current = input;
        input.show();
      });
    } finally {
      disposables.forEach((d) => d.dispose());
    }
  }

  async showInputBox(params: InputBoxParameters): Promise<string> {
    const disposables: Disposable[] = [];
    try {
      return await new Promise<string>((resolve, reject) => {
        const input = window.createInputBox();
        input.title = params.title;
        input.step = params.step;
        input.totalSteps = params.totalSteps;
        input.value = params.value ?? '';
        input.prompt = params.prompt;
        input.placeholder = params.placeholder;
        input.password = !!params.password;
        input.ignoreFocusOut = true;
        input.buttons = [...(params.step > 1 ? [QuickInputButtons.Back] : []), ...(params.buttons ?? [])];
        let validating = params.validate('');
        disposables.push(
          input.onDidTriggerButton((b) =>
            b === QuickInputButtons.Back ? reject(InputFlowAction.back) : undefined,
          ),
          input.onDidAccept(async () => {
            const value = input.value;
            input.enabled = false;
            input.busy = true;
            if (!(await params.validate(value))) resolve(value);
            input.enabled = true;
            input.busy = false;
          }),
          input.onDidChangeValue(async (text) => {
            const current = params.validate(text);
            validating = current;
            const message = await current;
            if (current === validating) input.validationMessage = message;
          }),
          input.onDidHide(() => reject(InputFlowAction.cancel)),
        );
        this.current?.dispose();
        this.current = input;
        input.show();
      });
    } finally {
      disposables.forEach((d) => d.dispose());
    }
  }
}

export { InputFlowAction };
