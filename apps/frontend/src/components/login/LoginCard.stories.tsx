import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import { LoginCard } from "./LoginCard.tsx";

const meta = {
  title: "Forms/LoginCard",
  component: LoginCard,
  parameters: { layout: "centered" },
  args: { authenticate: async () => new Response(null, { status: 200 }) },
} satisfies Meta<typeof LoginCard>;

export default meta;

type Story = StoryObj<typeof meta>;

async function openSignup(element: HTMLElement) {
  const canvas = within(element);
  await userEvent.click(canvas.getByRole("button", { name: "アカウントの新規登録" }));
}

async function submitExample(element: HTMLElement, action = "ログイン") {
  const canvas = within(element);
  await userEvent.type(canvas.getByLabelText(/ユーザー名/), "demo");
  await userEvent.type(canvas.getByLabelText(/パスワード/, { selector: "input" }), "example123");
  await userEvent.click(canvas.getByRole("button", { name: action }));
}

export const Default: Story = {};

export const Signup: Story = {
  name: "新規登録",
  play: ({ canvasElement }) => openSignup(canvasElement),
};

export const Invalid: Story = {
  name: "入力エラー",
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ログイン" }));
    await canvas.findByText("パスワードを8〜256文字で入力してください");
  },
};

export const Pending: Story = {
  name: "送信中",
  args: { authenticate: () => new Promise<Response>(() => {}) },
  play: ({ canvasElement }) => submitExample(canvasElement),
};

export const LoginFailed: Story = {
  name: "ログイン失敗",
  args: { authenticate: async () => new Response(null, { status: 401 }) },
  play: async ({ canvasElement, canvas }) => {
    await submitExample(canvasElement);
    await canvas.findByText("ログインに失敗しました");
  },
};

export const UsernameTaken: Story = {
  name: "ユーザー名の重複",
  args: { authenticate: async () => new Response(null, { status: 409 }) },
  play: async ({ canvasElement, canvas }) => {
    await openSignup(canvasElement);
    await submitExample(canvasElement, "新規登録");
    await canvas.findByText("このユーザー名はすでに使われています");
  },
};

export const Success: Story = {
  name: "ログイン成功",
  play: async ({ canvasElement, canvas }) => {
    await submitExample(canvasElement);
    await canvas.findByText("ログインしました");
  },
};
