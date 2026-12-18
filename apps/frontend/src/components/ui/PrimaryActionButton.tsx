import { Button, type ButtonProps } from "@yamada-ui/react";

export function PrimaryActionButton(props: ButtonProps) {
  return (
    <Button
      type="button"
      w="full"
      h="14"
      rounded="full"
      bg="app.primary"
      color="white"
      _hover={{ bg: "app.primary/90" }}
      _active={{ bg: "app.primary/80" }}
      {...props}
    />
  );
}
