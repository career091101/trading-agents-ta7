def poorly_formatted(x, y):
    """This function has bad formatting"""
    result = x + y
    if result > 10:
        print("Big number")
    else:
        print("Small number")
    return result


class BadClass:
    def __init__(self, name):
        self.name = name

    def greet(self):
        print(f"Hello {self.name}!")


# Unused imports
